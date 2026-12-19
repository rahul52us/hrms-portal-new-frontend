import axios from "axios";
import { makeAutoObservable, runInAction } from "mobx";

export interface OfficeLocationItem {
  _id: string;
  company?: string;
  name: string;
  code: string;
  address?: string;
  city: string;
  state?: string;
  country?: string;
  pinCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  is_active?: boolean;
}

export type OfficeLocationImpact = {
  location: { _id: string; name: string; code: string };
  counts: { employees: number; enabledEmployees: number; hrScopes: number; policyAssignments: number; assets: number };
  blockers: Array<{ key: string; count: number; label: string; resolution: string; href: string }>;
  canDelete: boolean; canDeactivate: boolean;
};

class LocationStore {
  locations: OfficeLocationItem[] = [];
  isLoading = false;
  isSubmitting = false;
  error: string | null = null;
  mutationError: string | null = null;
  scopeNotice = "";
  private requestSequence = 0;
  pagination: { page: number; limit: number; total: number; totalPages?: number } | null = null;
  activeCompanyId = "";

  constructor() {
    makeAutoObservable(this);
  }

  clearLocations = () => {
    this.locations = [];
    this.pagination = null;
    this.activeCompanyId = "";
    this.scopeNotice = "";
    this.requestSequence += 1;
  };

  fetchLocations = async (companyId?: string, page = 1, limit = 20, search = "", activeOnly = false) => {
    const selectedCompanyId = String(companyId || "").trim();

    if (!selectedCompanyId) {
      runInAction(() => {
        this.clearLocations();
        this.isLoading = false;
      });
      return;
    }

    runInAction(() => {
      this.error = null;
      this.isLoading = true;

      if (this.activeCompanyId !== selectedCompanyId) {
        this.locations = [];
        this.pagination = null;
      }

      this.activeCompanyId = selectedCompanyId;
    });

    const sequence = ++this.requestSequence;
    try {
      const { data } = await axios.get("/locations/list", {
        params: {
          companyId: selectedCompanyId,
          page,
          limit,
          search,
          activeOnly: activeOnly ? "true" : undefined,
        },
      });

      runInAction(() => {
        if (sequence !== this.requestSequence) return;
        this.locations = data.data || [];
        this.scopeNotice = data.scopeNotice || "";
        this.pagination = data.pagination || {
          page,
          limit,
          total: Array.isArray(data.data) ? data.data.length : 0,
          totalPages: 1,
        };
      });
    } catch (err: any) {
      runInAction(() => {
        if (sequence !== this.requestSequence) return;
        this.error = err?.response?.data?.message || err?.response?.data?.error || "Failed to fetch locations";
        this.locations = [];
        this.pagination = null;
      });
    } finally {
      runInAction(() => {
        if (sequence !== this.requestSequence) return;
        this.isLoading = false;
      });
    }
  };

  createLocation = async (payload: {
    companyId?: string;
    name: string;
    code: string;
    address?: string;
    city: string;
    state?: string;
    country?: string;
    pinCode?: string;
    latitude?: number | null;
    longitude?: number | null;
    is_active?: boolean;
  }) => {
    this.isSubmitting = true;
    this.mutationError = null;

    try {
      const { data } = await axios.post("/locations/create", payload);
      return data;
    } catch (err: any) {
      runInAction(() => {
        this.mutationError = err?.response?.data?.message || err?.response?.data?.error || "Create failed";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isSubmitting = false;
      });
    }
  };

  updateLocation = async (id: string, payload: Partial<OfficeLocationItem>) => {
    this.isSubmitting = true;
    this.mutationError = null;

    try {
      const { data } = await axios.put(`/locations/update/${id}`, payload);

      runInAction(() => {
        this.locations = this.locations.map((location) =>
          location._id === id ? data.data : location
        );
      });

      return data;
    } catch (err: any) {
      runInAction(() => {
        this.mutationError = err?.response?.data?.message || err?.response?.data?.error || "Update failed";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isSubmitting = false;
      });
    }
  };

  deleteLocation = async (id: string) => {
    this.isSubmitting = true;
    this.mutationError = null;

    try {
      await axios.delete(`/locations/delete/${id}`);

      runInAction(() => {
        this.locations = this.locations.filter((location) => location._id !== id);
      });
    } catch (err: any) {
      runInAction(() => {
        this.mutationError = err?.response?.data?.message || err?.response?.data?.error || "Delete failed";
      });
      throw err;
    } finally {
      runInAction(() => {
        this.isSubmitting = false;
      });
    }
  };

  getLocationImpact = async (id: string, signal?: AbortSignal): Promise<OfficeLocationImpact> => {
    return (await axios.get(`/locations/${id}/impact`, { signal, timeout: 30000 })).data.data;
  };
}

export const locationStore = new LocationStore();
