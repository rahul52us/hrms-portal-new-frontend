// stores/authStore.ts
import { makeAutoObservable, reaction, runInAction } from "mobx";
import { policyReadContextKey, workforcePolicyStore } from "../workforcePolicyStore/workforcePolicyStore";
import axios from "axios";
import { AUTH_TOKEN, BACKEND_URL, ENCRYPT_SECRET_KEY, USER_SESSION_DATA } from "../../config/utils/variables";
import stores from "../stores";
import CryptoJS from "crypto-js";
import { hasPermission as checkUserPermission } from "../../config/utils/permissions";

const AUTH_REQUEST_TIMEOUT_MS = 45_000;

function isTransientNetworkOrTimeout(err: any): boolean {
  const status = err?.response?.status;
  const code = String(err?.code || "").toUpperCase();
  const message = String(err?.message || "").toLowerCase();
  if (typeof status === "number") {
    return status >= 502;
  }
  return (
    !err?.response ||
    code === "ECONNABORTED" ||
    code === "ERR_NETWORK" ||
    message.includes("timeout") ||
    message.includes("network error")
  );
}

function formatAuthRequestError(err: any, fallback: string): string {
  const serverMessage = err?.response?.data?.message || err?.response?.data?.error;
  if (serverMessage) {
    return String(serverMessage);
  }
  const code = String(err?.code || "").toUpperCase();
  const rawMessage = String(err?.message || "").toLowerCase();
  if (code === "ECONNABORTED" || rawMessage.includes("timeout")) {
    return "The server took too long to respond. Please check your connection and try again.";
  }
  if (!err?.response || code === "ERR_NETWORK" || rawMessage.includes("network error")) {
    return "Unable to reach the server right now. Please check your internet connection and try again.";
  }
  return String(err?.message || fallback);
}

interface Notification {
  title?: any;
  message: string;
  type?: any;
  placement?: string;
  action?: any;
  duration?:number
}

export interface PasswordLoginPayload {
  username: string;
  password: string;
}

class AuthStore {
  user: any = null;
  role: any = null;
  token: string | null = null;
  isLoading: boolean = false;
  error: string | null = null;
  notification: Notification | null = null;
  company: any = undefined
  memberships: any[] = [];
  activeMembership: any = null;
  sessionReady = false;

  constructor() {
    makeAutoObservable(this);
    // Invalidate cached policy reads on account, role, permission, or HR/department scope changes.
    reaction(() => policyReadContextKey(this.user, this.role), () => workforcePolicyStore.clear());
    axios.defaults.baseURL = BACKEND_URL
    axios.defaults.timeout = 0;

    // Attach token automatically for all requests
    axios.interceptors.request.use(
      (config) => {
        if (typeof window !== "undefined") {
          const token = localStorage.getItem(AUTH_TOKEN);
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const requestUrl = String(error?.config?.url || "");
        const isAuthPublicCall =
          requestUrl.includes("/auth/login") ||
          requestUrl.includes("/auth/forgot-password") ||
          requestUrl.includes("/auth/reset-password") ||
          requestUrl.includes("/auth/set-password");
        if (error.response && error.response.status === 401 && !isAuthPublicCall) {
          this.logout(); // Logout on 401 for authenticated requests
        }
        return Promise.reject(error);
      }
    );

    if (typeof window !== "undefined") {
      this.initializeUser().catch(() => undefined);
    }
  }

  changePassword = async (sendData: any) => {
    try {
      const { data } = await axios.post("/auth/change-password", {...sendData,company : stores.auth.company});
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };


  // Initialize User Session
  initializeUser = async () => {
    if (typeof window === "undefined") {
      return;
    }

    this.isLoading = true;
    try {
      const savedToken = localStorage.getItem(AUTH_TOKEN);
      if (savedToken) {
        this.token = savedToken;
        await this.fetchUser();
      }
    } finally {
      runInAction(() => {
        this.isLoading = false;
        this.sessionReady = true;
      });
    }
  };

   forgotPasswordStore = async (value: any) => {
    try {
      const { data } = await axios.post("/auth/forgot-password", value);
      return data.data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err?.message);
    }
  };

  setPassword = async (value: { token: string; password: string }) => {
    try {
      const { data } = await axios.post("/auth/set-password", value);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err?.message);
    }
  };

  resetPassword = async (value: { token: string; password: string }) => {
    try {
      const { data } = await axios.post("/auth/reset-password", value);
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err?.message);
    }
  };

  openNotification = (data: {
    title: any;
    message: string;
    type?: string;
    placement?: string;
    action?: any;
    duration?:number
  }) => {
    this.notification = {
      title: data.title,
      message: data.message,
      type: data.type ? data.type : "success",
      placement: data.placement ? data.placement : "bottom",
      action: data.action ? data.action : null,
    };
  };

  closeNotication = () => {
    this.notification = null;
  };


  restoreUser = () => {
    try {
      const authorization_token = AUTH_TOKEN;
      if (authorization_token) {
        const storedData = sessionStorage.getItem(
          USER_SESSION_DATA!
        );
        if (storedData) {
          return this.getUserFromSessionStorage()
        } else {
          this.doLogout();
          return false;
        }
      } else {
        this.doLogout();
        return false;
      }
    } catch ({}) {
      this.user = null;
      this.doLogout();
    }
  };

  doLogout = () => {
    this.logout();
  };

  clearLocalStorage = () => {
    localStorage.removeItem(
      AUTH_TOKEN as string
    );
    sessionStorage.removeItem(USER_SESSION_DATA!);
  };
  private warmupStarted = false;

  warmupAuthConnection = () => {
    if (typeof window === "undefined" || this.warmupStarted) {
      return;
    }
    this.warmupStarted = true;
    // Wake the serverless backend on login mount so cold-start latency finishes while the user types.
    void axios.get("/", { timeout: 15_000 }).catch(() => undefined);
  };

  private postAuthWithRetry = async (url: string, data: any, config: Record<string, any> = {}) => {
    const requestConfig = { ...config, timeout: AUTH_REQUEST_TIMEOUT_MS };
    try {
      return await axios.post(url, data, requestConfig);
    } catch (err: any) {
      if (!isTransientNetworkOrTimeout(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800));
      return await axios.post(url, data, requestConfig);
    }
  };

  loginWithPassword = async (payload: PasswordLoginPayload) => {
    this.isLoading = true;
    this.error = null;
    try {
      const response = await this.postAuthWithRetry("/auth/login/password", {
        username: payload.username,
        password: payload.password,
      });
      const token =
        response?.data?.data?.authorization_token ||
        response?.data?.data?.accessToken ||
        response?.data?.data?.token ||
        response?.data?.accessToken ||
        response?.data?.token ||
        null;

      if (!token) {
        const message = response?.data?.message || "Invalid login response from server.";
        runInAction(() => { this.error = message; });
        throw new Error(message);
      }

      runInAction(() => { this.token = token; });

      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_TOKEN, token);
      }

      await this.fetchUser({ throwOnError: true });
      if (!this.user) {
        this.logout();
        throw new Error("Unable to load your workspace profile. Please try again.");
      }

      runInAction(() => { this.sessionReady = true; });
      return response?.data;
    } catch (err: any) {
      const message = formatAuthRequestError(err, "Login failed.");
      runInAction(() => { this.error = message; });
      return Promise.reject(err?.response?.data || { message });
    } finally {
      runInAction(() => { this.isLoading = false; });
    }
  };


  uploadFile = async (sendData: any) => {
    try {
      const { data } = await axios.post("/file/upload", {...sendData,company : stores.auth.company});
      return data;
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  saveUserToSessionStorage(user: any) {
    if (typeof window !== "undefined" && user) {
      const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(user),
        ENCRYPT_SECRET_KEY
      ).toString();
      sessionStorage.setItem(USER_SESSION_DATA, encryptedData);
    }
  }

  // Fetch User Info
  fetchUser = async (options: { throwOnError?: boolean } = {}) => {
    if (!this.token) return;

    try {
      const response = await this.postAuthWithRetry(
        "/auth/me",
        {},
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        }
      );

      const responseData = response?.data?.data || {};
      const memberships = Array.isArray(responseData?.memberships) ? responseData.memberships : [];
      const activeMembership = responseData?.activeMembership || null;
      const activeCompany = responseData?.activeCompany || activeMembership?.company || null;
      const resolvedRole =
        responseData?.effectiveRole ||
        activeMembership?.role ||
        responseData?.role ||
        "user";

      const identity = { ...responseData };
      delete identity.memberships;
      delete identity.activeMembership;
      delete identity.activeCompany;
      delete identity.effectiveRole;

      // Publish the resolved identity together so observers never see mixed company/role state.
      runInAction(() => {
        this.error = null;
        this.user = {
          ...identity,
          company: activeCompany?._id || activeMembership?.companyId || identity?.company,
          companyDetails: activeCompany || identity?.companyDetails,
          role: resolvedRole,
        };
        this.memberships = memberships;
        this.activeMembership = activeMembership;
        this.company = this.user.company;
        this.role = resolvedRole;
      });
      this.saveUserToSessionStorage(this.user);

      // If there's a company field
      // this.company = this.user?.company;
    } catch (err: any) {
      const message = formatAuthRequestError(err, "Failed to fetch user info.");
      runInAction(() => { this.error = message; });
      if (options.throwOnError) {
        this.logout();
        throw err?.response?.data || new Error(message);
      }
    }
  };

  getUserFromSessionStorage() {
    if (typeof window === "undefined") return false;

    const storedData = sessionStorage.getItem(USER_SESSION_DATA);
    if (!storedData) return false;

    try {
      const decryptedBytes = CryptoJS.AES.decrypt(storedData, ENCRYPT_SECRET_KEY);
      const decryptedData = decryptedBytes.toString(CryptoJS.enc.Utf8);
      return decryptedData ? JSON.parse(decryptedData) : false;
    } catch ({}) {
      return false;
    }
  }

  getCompanyUsers = async (sendData : any = {}) => {
    try {
      const { data } = await axios.post(`auth/get/users`,{},{params : {...sendData}});
      return data.data?.map((item : any) => ({user : {...item}})) || [];
    } catch (err: any) {
      return Promise.reject(err?.response?.data || err);
    }
  };

  hasPermission = (permissionKey: string) => {
    return checkUserPermission(this.user, permissionKey);
  };

  // Logout user
  logout = () => {
    this.token = null;
    this.user = null;
    this.role = null;
    this.company = undefined;
    this.memberships = [];
    this.activeMembership = null;
    this.error = null;
    this.sessionReady = true;

    if (typeof window !== "undefined") {
      this.clearLocalStorage();
    }
  };
}

export const authStore = new AuthStore();
