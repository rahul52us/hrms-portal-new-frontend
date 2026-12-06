"use client";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";

import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertIcon,
  AlertTitle,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  HStack,
  IconButton,
  Radio,
  RadioGroup,
  SimpleGrid,
  StatArrow,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  useColorModeValue,
  useToast,
  VStack
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiBriefcase,
  FiCheckCircle,
  FiEdit2,
  FiGlobe,
  FiInfo,
  FiLock,
  FiMail,
  FiPlus,
  FiShield,
  FiUnlock,
  FiUsers
} from "react-icons/fi";
import ConfirmationModal from "../../../component/common/ConfirmationModal/ConfirmationModal";
import { getApiErrorMessage } from "../../../config/utils/apiError";
import { readFileAsBase64 } from "../../../config/utils/utils";
import stores from "../../../store/stores";
import UsersView from "../../users/UsersView";
import UserDrawer from "../../users/components/UserDrawer";
import CompanyForm from "./CompanyForm";
import UserTable from "./users/UserTable";
import DashboardDrawer from "../../../component/common/Drawer/DashboardDrawer";

const createMemberForm = (companyId: string, role = "admin") => ({
  code: "",
  name: "",
  username: "",
  password: "",
  confirmPassword: "",
  pic: { file: null, isAdd: 0, isDeleted: 0, url: "" },
  expectedPhotoUrl: "",
  mobileNumber: "",
  department: "",
  city: "",
  state: "",
  designation: "",
  joiningDate: "",
  dateOfBirth: "",
  gender: "",
  role,
  companyId,
  companyName: "",
  createCompany: false,
  resendSetupEmail: false,
  sendInvite: role === "admin",
  reportingManager: null,
});
const isRealFile = (value: unknown): value is File => typeof File !== "undefined" && value instanceof File;
type CompanyStatusScope = "company_admin" | "all_users";

// Modern Stat Card with gradient accent
const StatCard = ({
  label,
  value,
  subtext,
  icon: IconEl,
  trend,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: any;
  trend?: { value: number; isUp: boolean };
}) => {
  const borderColor = useColorModeValue("gray.100", "gray.700");
  const iconBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const iconColor = useColorModeValue("blue.600", "blue.300");

  return (
    <Box
      p={5}
      bg={useColorModeValue("white", "gray.800")}
      borderRadius="2xl"
      border="1px solid"
      borderColor={borderColor}
      transition="all 0.2s"
      _hover={{ transform: "translateY(-2px)", shadow: "md", borderColor: "blue.300" }}
      position="relative"
      overflow="hidden"
      h="full"
    >
      <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, blue.500, purple.500)" />
      <HStack justify="space-between" align="flex-start" gap={3}>
        <Box minW={0}>
          <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase" letterSpacing="wider" noOfLines={1}>
            {label}
          </Text>
          <Text
            fontSize={typeof value === "string" && value.length > 8 ? { base: "lg", md: "xl" } : { base: "2xl", md: "3xl" }}
            fontWeight="800"
            mt={2}
            letterSpacing="tight"
            lineHeight="1.2"
            sx={{ fontVariantNumeric: "tabular-nums" }}
          >
            {value}
          </Text>
          {trend && (
            <HStack spacing={1} mt={1}>
              <StatArrow type={trend.isUp ? "increase" : "decrease"} />
              <Text fontSize="xs" color={trend.isUp ? "green.500" : "red.500"} fontWeight="500">
                {Math.abs(trend.value)}%
              </Text>
              {subtext && <Text fontSize="xs" color="gray.500">vs last month</Text>}
            </HStack>
          )}
          {subtext && !trend && <Text fontSize="xs" color="gray.500" mt={1} noOfLines={1}>{subtext}</Text>}
        </Box>
        <Flex
          bg={iconBg}
          p={2.5}
          borderRadius="xl"
          color={iconColor}
          flexShrink={0}
        >
          <IconEl size={20} />
        </Flex>
      </HStack>
    </Box>
  );
};

// Compact Info Row Component
const InfoRow = ({
  label,
  value,
  icon: IconEl,
}: {
  label: string;
  value: string;
  icon: any;
}) => {
  return (
    <HStack spacing={3} align="flex-start">
      <Flex
        w="30px"
        h="30px"
        flexShrink={0}
        bg={useColorModeValue("gray.100", "gray.700")}
        borderRadius="lg"
        align="center"
        justify="center"
        color={useColorModeValue("blue.500", "blue.300")}
      >
        <IconEl size={14} />
      </Flex>
      <Box minW={0} flex="1">
        <Text fontSize="xs" fontWeight="600" color="gray.500" textTransform="uppercase" letterSpacing="wide">
          {label}
        </Text>
        <Text fontSize="sm" fontWeight="500" color={useColorModeValue("gray.700", "gray.200")} wordBreak="break-word">
          {value || "—"}
        </Text>
      </Box>
    </HStack>
  );
};

const CompanyAdminWorkspace = ({
  company,
  onBack,
  onCompanyRefresh,
}: {
  company: any;
  onBack: () => void;
  onCompanyRefresh: () => Promise<any>;
}) => {
  const router = useRouter();
  const toast = useToast();
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.150");
  const mutedText = useColorModeValue("gray.500", "gray.400");
  const cardBg = useColorModeValue("white", "#131A26");
  const subtleBg = useColorModeValue("gray.50", "#0E1522");
  const headingColor = useColorModeValue("gray.900", "white");
  const dialogOptionBg = useColorModeValue("white", "gray.800");
  const dialogActiveDangerBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.14)");
  const dialogActiveSuccessBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.14)");
  const dialogHeaderDangerBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.12)");
  const dialogHeaderSuccessBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.12)");
  const dialogIconDangerBg = useColorModeValue("red.100", "rgba(239, 68, 68, 0.25)");
  const dialogIconSuccessBg = useColorModeValue("green.100", "rgba(34, 197, 94, 0.25)");
  const dialogFooterBg = useColorModeValue("gray.50", "gray.900");
  const dialogWarningInfoBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.14)");
  const dialogWarningAlertBg = useColorModeValue("orange.50", "rgba(249, 115, 22, 0.14)");
  const setupNoticeBg = useColorModeValue("orange.50", "orange.900");
  const setupNoticeBorderColor = useColorModeValue("orange.200", "orange.700");

  const {
    userStore: { createCompanyAdmin, createManagedUser, updateManagedUser, deleteManagedUser },
    auth: { user: currentUser },
    companyStore: { deleteManagedCompany, setSelectedCompanyId, updateManagedCompany },
  } = stores;

  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [drawerState, setDrawerState] = useState<any>({
    type: "admin-add",
    isOpen: false,
    data: null,
  });
  const [activeTab, setActiveTab] = useState(0);
  const [isEditCompanyOpen, setIsEditCompanyOpen] = useState(false);
  const [isDeleteCompanyOpen, setIsDeleteCompanyOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [setupNotice, setSetupNotice] = useState<any>(null);
  const [statusActionScope, setStatusActionScope] = useState<CompanyStatusScope>("company_admin");
  const cancelStatusRef = useRef<HTMLButtonElement | null>(null);
  const showToast = (options: any) =>
    toast({
      position: "top-right",
      isClosable: true,
      ...options,
    });
  const isCompanyInactive = company?.is_active === false;
  const companyRestrictionMessage = `${company?.company_name || "This company"} is inactive. Management actions are disabled until the company is reactivated. User login access depends on each account's status.`;
  const companyStatusActionLabel = isCompanyInactive ? "Activate" : "Deactivate";
  const usersTabIndex = 1;
  const isUsersTab = activeTab === usersTabIndex;

  const refreshAll = async () => {
    await onCompanyRefresh();
    setAdminRefreshKey((prev) => prev + 1);
  };

  const copySetupLink = async (setupUrl: string) => {
    if (!setupUrl || typeof navigator === "undefined") {
      return;
    }

    const copied = await navigator.clipboard.writeText(setupUrl).then(() => true).catch(() => false);
    showToast({
      title: copied ? "Setup link copied" : "Unable to copy setup link",
      description: copied ? "Share this link with the company admin." : setupUrl,
      status: copied ? "success" : "warning",
      duration: copied ? 3000 : 7000,
    });
  };

  const openStatusDialog = () => {
    setStatusActionScope("company_admin");
    setIsStatusDialogOpen(true);
  };

  const closeStatusDialog = () => {
    setIsStatusDialogOpen(false);
    setStatusActionScope("company_admin");
  };

  const handleAddSubmit = async (formData: any) => {
    try {
      setLoading(true);
      const payload = { ...formData, companyId: company._id };

      if (payload.pic?.isDeleted) {
        payload.pic = {
          isDeleted: 1,
          isAdd: 0,
        };
      }

      if (isRealFile(payload.pic?.file)) {
        const buffer = await readFileAsBase64(payload.pic.file);
        payload.pic = {
          buffer,
          filename: payload.pic.file.name,
          type: payload.pic.file.type,
          isAdd: 1,
          isDeleted: payload.pic?.isDeleted || 0,
        };
      }

      const isCompanyAdmin = String(payload.role || "").toLowerCase() === "admin";
      const response = isCompanyAdmin
        ? await createCompanyAdmin({
            ...payload,
            sendInvite: payload.sendInvite !== false,
          })
        : await createManagedUser({
            ...payload,
            sendInvite: payload.sendInvite === true,
          });
      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });

      const setup = response?.data?.setup;
      const setupLinkCopied =
        setup?.emailSent === false &&
        setup?.setupUrl &&
        typeof navigator !== "undefined"
          ? await navigator.clipboard.writeText(setup.setupUrl).then(() => true).catch(() => false)
          : false;
      if (setup?.emailSent === false && setup?.setupUrl) {
        setSetupNotice({
          name: formData.name,
          username: formData.username,
          setupUrl: setup.setupUrl,
          emailError: setup.emailError,
          copied: setupLinkCopied,
        });
      } else {
        setSetupNotice(null);
      }
      const createdRoleLabel = isCompanyAdmin ? "Company admin" : "Department head";
      showToast({
        title: `${createdRoleLabel} added`,
        description:
          setup?.emailSent === false && setup?.setupUrl
            ? setupLinkCopied
              ? "Account created. SMTP did not send email, so the setup link was copied to clipboard."
              : `Account created. Setup link: ${setup.setupUrl}`
            : `${formData.name} can now access ${company.company_name}.`,
        status: "success",
        duration: setup?.emailSent === false ? 9000 : 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to create account",
        description: getApiErrorMessage(err, "Please review the account details and try again."),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (values: any) => {
    try {
      setLoading(true);
      const payload = { ...values, companyId: company._id };

      if (payload.pic?.isDeleted) {
        payload.pic = {
          isDeleted: 1,
          isAdd: 0,
        };
      }

      if (isRealFile(payload.pic?.file)) {
        const buffer = await readFileAsBase64(payload.pic.file);
        payload.pic = {
          buffer,
          filename: payload.pic.file.name,
          type: payload.pic.file.type,
          isAdd: 1,
          isDeleted: payload.pic?.isDeleted || 0,
        };
      }

      await updateManagedUser(values.id || values._id, payload);

      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });

      showToast({
        title: "Account updated",
        description: `${values.name} has been updated successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to update account",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const memberRoleOptions = [
    { label: "Company Admin", value: "admin" },
  ];

  const updateRole = (nextRole: string) => {
    setDrawerState((prev: any) => ({
      ...prev,
      data: {
        ...(prev.data || createMemberForm(company._id, nextRole)),
        role: nextRole,
        resendSetupEmail: nextRole !== "admin" && nextRole !== "departmenthead",
        sendInvite: nextRole === "admin" ? prev.data?.sendInvite !== false : false,
        reportingManager: prev.data?.reportingManager || null,
      },
    }));
  };

  const setManagerSelection = (selectedManager: any) =>
    setDrawerState((prev: any) => ({
      ...prev,
      data: {
        ...prev.data,
        reportingManager: selectedManager || null,
      },
    }));

  const openUsersManagement = () => {
    if (isCompanyInactive) {
      showToast({
        title: "Company is inactive",
        description: companyRestrictionMessage,
        status: "warning",
        duration: 4000,
      });
      return;
    }
    setSelectedCompanyId(company._id);
    router.push("/dashboard/users");
  };

  const handleCompanyStatusToggle = async () => {
    const selectedScope = statusActionScope;
    try {
      setLoading(true);
      const response = await stores.companyStore.updateManagedCompanyStatus(
        company._id,
        Boolean(isCompanyInactive),
        selectedScope
      );

      await refreshAll();
      closeStatusDialog();
      showToast({
        title:
          selectedScope === "all_users"
            ? isCompanyInactive
              ? "Company and users activated"
              : "Company and users deactivated"
            : isCompanyInactive
              ? "Company admin activated"
              : "Company admin deactivated",
        description:
          response?.data?.message ||
          (selectedScope === "all_users"
            ? isCompanyInactive
              ? `${company.company_name} and all company users have been activated.`
              : `${company.company_name} and all company users have been deactivated.`
            : isCompanyInactive
              ? `${company.company_name} can now resume management activities. User account statuses were left unchanged.`
              : `${company.company_name} management access has been deactivated. User account statuses were left unchanged.`),
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to update company status",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyEditSubmit = async (values: any) => {
    try {
      setLoading(true);

      const existingLogoUrl = company?.logo?.url || "";
      const nextLogo = values?.logo || {};
      const nextFile = nextLogo?.file;
      const removedExistingLogo = !nextFile && !nextLogo?.url && Boolean(existingLogoUrl);
      const shouldReplaceLogo = isRealFile(nextFile);

      const companyDetails: any = {
        company_name: values.company_name,
        companyCode: values.companyCode,
        companyType: values.companyType,
        tenantSlug: values.tenantSlug || values.company_name,
        customDomain: values.customDomain,
        companyEmail: values.companyEmail,
        mobileNo: values.mobileNo,
        workNo: values.workNo,
        webLink: values.webLink,
        bio: values.bio,
        primaryThemeColor: values.primaryThemeColor,
        verified_email_allowed: values.verified_email_allowed,
        registeredAddress: values.registeredAddress,
        isLogoEdit: shouldReplaceLogo,
        expectedLogoUrl: existingLogoUrl,
      };

      if (shouldReplaceLogo) {
        const buffer = await readFileAsBase64(nextFile);
        companyDetails.logo = {
          buffer,
          filename: nextFile.name,
          type: nextFile.type,
        };
      } else if (removedExistingLogo) {
        companyDetails.logo = null;
      }

      const response = await updateManagedCompany(company._id, { companyDetails });

      await refreshAll();
      setIsEditCompanyOpen(false);

      showToast({
        title: "Company updated",
        description: response?.data?.message || `${values.company_name} has been updated successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Failed to update company",
        description: getApiErrorMessage(err, "Please review the company details and try again."),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMemberDelete = async () => {
    const targetUserId = drawerState?.data?._id;
    if (!targetUserId) {
      return;
    }

    try {
      setLoading(true);
      const response = await deleteManagedUser(targetUserId);
      await refreshAll();
      setDrawerState({ type: "admin-add", isOpen: false, data: null });
      showToast({
        title: "Account deleted",
        description: response?.message || "Account deleted successfully.",
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to delete account",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyDelete = async () => {
    try {
      setLoading(true);
      const response = await deleteManagedCompany(company._id);
      setSelectedCompanyId("");
      await onCompanyRefresh();
      setIsDeleteCompanyOpen(false);
      onBack();
      showToast({
        title: "Company deleted",
        description: response?.data?.message || `${company.company_name} has been deleted successfully.`,
        status: "success",
        duration: 4000,
      });
    } catch (err: any) {
      showToast({
        title: "Unable to delete company",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box w="full" minW={0}>
      <Box maxW="1500px" mx="auto" w="full">
        <VStack spacing={6} align="stretch">
          {isCompanyInactive ? (
            <Alert status="warning" borderRadius="2xl" alignItems="start">
              <AlertIcon mt={1} />
              <Box>
                <AlertTitle>Management is paused for this company</AlertTitle>
                <AlertDescription>{companyRestrictionMessage}</AlertDescription>
              </Box>
            </Alert>
          ) : null}

          {setupNotice?.setupUrl ? (
            <Alert status="warning" borderRadius="2xl" alignItems="start">
              <AlertIcon mt={1} />
              <Box flex="1">
                <AlertTitle>Setup email was not sent</AlertTitle>
                <AlertDescription>
                  <VStack align="stretch" spacing={3} mt={1}>
                    <Text>
                      Share this setup link with {setupNotice.name || setupNotice.username || "the company admin"} so they can set their password.
                      {setupNotice.emailError ? ` ${setupNotice.emailError}` : ""}
                    </Text>
                    <Box
                      p={3}
                      borderRadius="lg"
                      bg={setupNoticeBg}
                      border="1px solid"
                      borderColor={setupNoticeBorderColor}
                      wordBreak="break-all"
                      fontSize="sm"
                      fontWeight="600"
                    >
                      {setupNotice.setupUrl}
                    </Box>
                    <HStack spacing={3}>
                      <Button size="sm" colorScheme="orange" onClick={() => copySetupLink(setupNotice.setupUrl)}>
                        Copy Setup Link
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setSetupNotice(null)}>
                        Dismiss
                      </Button>
                    </HStack>
                  </VStack>
                </AlertDescription>
              </Box>
            </Alert>
          ) : null}

          {/* Header Section - Enhanced */}
          <Box
            bg={cardBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
            p={{ base: 4, md: 5 }}
            boxShadow="sm"
          >
            <Flex
              justify="space-between"
              align={{ base: "flex-start", xl: "center" }}
              direction={{ base: "column", xl: "row" }}
              gap={4}
            >
              <HStack spacing={{ base: 3, md: 4 }} minW={0} w="full">
                <IconButton
                  aria-label="Go back"
                  icon={<FiArrowLeft />}
                  variant="ghost"
                  size="sm"
                  onClick={onBack}
                  borderRadius="full"
                  flexShrink={0}
                />
                <PrivateAvatar
                  size="md"
                  name={company?.company_name}
                  src={company?.logo?.url}
                  bgGradient="linear(to-br, blue.500, purple.600)"
                  color="white"
                  fontWeight="bold"
                  flexShrink={0}
                />
                <Box minW={0} flex="1">
                  <Heading as="h1" size={{ base: "md", md: "lg" }} fontWeight="800" color={headingColor} noOfLines={1}>
                    {company?.company_name}
                  </Heading>
                  <HStack spacing={2} mt={1} flexWrap="wrap">
                    <Badge colorScheme="blue" variant="subtle" borderRadius="full" px={2.5} py={0.5} textTransform="capitalize">
                      {company?.companyType || "Company"}
                    </Badge>
                    <Badge
                      colorScheme={company?.is_active ? "green" : "red"}
                      variant="subtle"
                      borderRadius="full"
                      px={2.5}
                      py={0.5}
                    >
                      {company?.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </HStack>
                </Box>
              </HStack>

              <Box
                display={{ base: "grid", sm: "flex" }}
                gridTemplateColumns={{
                  base: "repeat(2, minmax(0, 1fr))",
                  sm: "none",
                }}
                flexWrap={{ sm: "wrap" }}
                gap={2.5}
                w={{ base: "full", xl: "auto" }}
                justifyContent={{ sm: "flex-start", xl: "flex-end" }}
                alignItems="center"
                flexShrink={0}
              >
                <Button
                  variant="outline"
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  leftIcon={<FiEdit2 />}
                  onClick={() => setIsEditCompanyOpen(true)}
                >
                  Edit Company
                </Button>
                <Button
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  colorScheme={company?.is_active ? "red" : "green"}
                  variant={company?.is_active ? "outline" : "solid"}
                  onClick={openStatusDialog}
                  isLoading={loading}
                >
                  {company?.is_active ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  colorScheme="red"
                  variant="outline"
                  onClick={() => setIsDeleteCompanyOpen(true)}
                  isLoading={loading && isDeleteCompanyOpen}
                >
                  Delete Company
                </Button>
                <Button
                  colorScheme="blue"
                  bgGradient="linear(to-r, blue.500, purple.600)"
                  _hover={{ bgGradient: "linear(to-r, blue.600, purple.700)" }}
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  w={{ base: "full", sm: "auto" }}
                  px={{ base: 3, sm: 4 }}
                  fontSize={{ base: "xs", sm: "sm" }}
                  whiteSpace="nowrap"
                  iconSpacing={{ base: 1.5, sm: 2 }}
                  leftIcon={<FiPlus size={14} />}
                  onClick={() =>
                    isUsersTab
                      ? openUsersManagement()
                      : setDrawerState({
                          type: "admin-add",
                          isOpen: true,
                          data: createMemberForm(company._id, "admin"),
                        })
                  }
                  isDisabled={isCompanyInactive}
                >
                  <Box as="span" display={{ base: "inline", sm: "none" }}>
                    {isUsersTab ? "Manage Team" : "Add Admin"}
                  </Box>
                  <Box as="span" display={{ base: "none", sm: "inline" }}>
                    {isUsersTab ? "Manage Employees" : "Add Company Admin"}
                  </Box>
                </Button>
              </Box>
            </Flex>
          </Box>

          {/* Stats Row - Modern Cards */}
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={5}>
            <StatCard
              label="Total Accounts"
              value={company?.userCount || 0}
              icon={FiUsers}
              subtext={`${company?.activeUserCount || 0} active`}
            />
            <StatCard
              label="Departments"
              value={company?.departments?.length || 0}
              icon={FiBriefcase}
            />
            <StatCard
              label="Reporting Model"
              value="Direct Manager"
              icon={FiShield}
            />
            <StatCard
              label="Company Code"
              value={company?.companyCode || "—"}
              icon={FiCheckCircle}
            />
          </SimpleGrid>

          {/* Tabs and Tables - Clean Design */}
          <Box>
            <Tabs
              variant="enclosed-colored"
              colorScheme="blue"
              index={activeTab}
              onChange={(index) => setActiveTab(index)}
              size="md"
            >
              <TabList borderBottom="1px solid" borderColor={borderColor} mb={4} gap={1}>
                {currentUser?.role !== "departmenthead" && (
                  <Tab
                    _selected={{ color: "blue.500", borderBottom: "2px solid", borderBottomColor: "blue.500", fontWeight: "600" }}
                    fontSize="sm"
                    fontWeight="500"
                  >
                    Company Admins
                  </Tab>
                )}
                <Tab
                  _selected={{ color: "blue.500", borderBottom: "2px solid", borderBottomColor: "blue.500", fontWeight: "600" }}
                  fontSize="sm"
                  fontWeight="500"
                >
                  Employees
                </Tab>
              </TabList>

              <TabPanels>
                {currentUser?.role !== "departmenthead" && (
                  <TabPanel px={0}>
                    {activeTab === 0 && (
                      <Box>
                        <UserTable
                          key={`admin-${company._id}-${adminRefreshKey}`}
                          companyId={company._id}
                          companyName={company.company_name}
                          title={`${company.company_name} - Company Admins`}
                          filterRole="admin"
                          filterType="admin"
                          onAdd={() =>
                            setDrawerState({
                              type: "admin-add",
                              isOpen: true,
                              data: createMemberForm(company._id, "admin"),
                            })
                          }
                          onEdit={(entry: any) =>
                            setDrawerState({
                              type: "admin-edit",
                              isOpen: true,
                              data: {
                                ...createMemberForm(company._id, "admin"),
                                id: entry._id,
                                code: entry.code || "",
                                name: entry.name || "",
                                username: entry.username || "",
                                pic: entry.pic ? { ...entry.pic, file: null, isAdd: 0, isDeleted: 0, url: entry.pic.url || "" } : { file: null, isAdd: 0, isDeleted: 0, url: "" },
                                expectedPhotoUrl: entry.pic?.url || "",
                                mobileNumber: entry.mobileNumber || "",
                                department: entry.department || "",
                                city: entry.city || "",
                                state: entry.state || "",
                                designation: entry.designation || "",
                                joiningDate: entry.joiningDate ? String(entry.joiningDate).slice(0, 10) : "",
                                dateOfBirth: entry.dateOfBirth ? String(entry.dateOfBirth).slice(0, 10) : "",
                                gender: typeof entry.gender === "number" ? entry.gender : "",
                                role: entry.role || "admin",
                                companyId: company._id,
                              },
                            })
                          }
                          onDelete={(entry: any) =>
                            setDrawerState({ type: "delete", isOpen: true, data: entry })
                          }
                          showAddButton={false}
                        />
                      </Box>
                    )}
                  </TabPanel>
                )}
                <TabPanel px={0}>
                  {isUsersTab && (
                    <UsersView scopedCompanyId={company._id} embedded />
                  )}
                </TabPanel>
              </TabPanels>
            </Tabs>
          </Box>

          {/* Company Details Section - Enhanced Grid */}
          <Card bg={cardBg} border="1px solid" borderColor={borderColor} borderRadius="2xl" shadow="sm">
            <CardHeader pb={0}>
              <Heading size="sm" fontWeight="700">
                Company Information
              </Heading>
            </CardHeader>
            <CardBody>
              <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
                <InfoRow label="Company Email" value={company?.companyEmail || "—"} icon={FiMail} />
                <InfoRow label="Phone" value={company?.mobileNo || company?.workNo || "—"} icon={FiBriefcase} />
                <InfoRow label="Website" value={company?.webLink || "—"} icon={FiGlobe} />
                <InfoRow label="Tenant Slug" value={company?.tenantSlug || "—"} icon={FiShield} />
                <InfoRow
                  label="Portal URL / Domain"
                  value={company?.customDomain || company?.tenantUrl || "—"}
                  icon={FiGlobe}
                />
                <InfoRow
                  label="User Activity"
                  value={`${company?.activeUserCount || 0} / ${company?.userCount || 0} active`}
                  icon={FiUsers}
                />
              </SimpleGrid>
            </CardBody>
          </Card>
        </VStack>
      </Box>

      {/* Drawers and Modals - Unchanged to preserve logic */}
      <UserDrawer
        isOpen={
          drawerState.isOpen &&
          (drawerState.type === "admin-add" || drawerState.type === "admin-edit")
        }
        onClose={() => setDrawerState({ type: "admin-add", isOpen: false, data: null })}
        userForm={
          drawerState.data ||
          createMemberForm(company._id, "admin")
        }
        setUserForm={(updater: any) =>
          setDrawerState((prev: any) => ({
            ...prev,
            data:
              typeof updater === "function"
                ? updater(prev.data || createMemberForm(company._id, "admin"))
                : updater,
          }))
        }
        roleOptions={memberRoleOptions}
        isSuperadmin={false}
        managedCompanies={[]}
        filteredCompanies={[company]}
        borderColor={borderColor}
        muted={mutedText}
        currentCompanyName={company.company_name}
        currentCompanyDepartments={company.departments || []}
        managerCompanyId={company._id}
        updateRole={updateRole}
        setManagerSelection={setManagerSelection}
        onSubmit={() =>
          drawerState.type === "admin-edit"
            ? handleEditSubmit(drawerState.data)
            : handleAddSubmit(drawerState.data)
        }
        loading={loading}
      />

      <ConfirmationModal
        isOpen={drawerState.type === "delete" && drawerState.isOpen}
        onClose={() => setDrawerState({ type: "admin-add", isOpen: false, data: null })}
        onConfirm={handleMemberDelete}
        title="Delete account?"
        description={`${drawerState?.data?.name || "This account"} will be removed from active management.`}
        // note="This is a soft delete for audit purposes. The member record remains in the database, but it will no longer appear in the UI."
        confirmText="Delete Account"
        isLoading={loading && drawerState.type === "delete"}
        tone="danger"
      />

      <ConfirmationModal
        isOpen={isDeleteCompanyOpen}
        onClose={() => setIsDeleteCompanyOpen(false)}
        onConfirm={handleCompanyDelete}
        title="Delete company?"
        description={`${company?.company_name || "This company"} will be removed from active management and hidden from the application.`}
        // note="This is a soft delete for audit purposes. The company record remains in the database, but it will no longer be shown or fetched in the UI."
        confirmText="Delete Company"
        isLoading={loading && isDeleteCompanyOpen}
        tone="danger"
      />

      <DashboardDrawer
        isOpen={isEditCompanyOpen}
        onClose={() => setIsEditCompanyOpen(false)}
        titlePrefix="Edit"
        titleSuffix="Company"
        subtitle="Update the company profile, tenant, and contact details."
        footerContent={
          <Flex gap={3} w="100%" justify="flex-end" flexWrap="wrap">
            <Button
              size="md"
              variant="outline"
              onClick={() => setIsEditCompanyOpen(false)}
              borderRadius="xl"
              fontWeight="600"
              flex={{ base: 1, sm: "0 0 auto" }}
              minW={{ sm: "120px" }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="company-form"
              size="md"
              colorScheme="blue"
              bgGradient="linear(to-r, blue.500, purple.600)"
              _hover={{ bgGradient: "linear(to-r, blue.600, purple.700)" }}
              isLoading={loading}
              borderRadius="xl"
              fontWeight="700"
              px={6}
              flex={{ base: 1, sm: "0 0 auto" }}
              minW={{ sm: "156px" }}
            >
              Save Changes
            </Button>
          </Flex>
        }
      >
        <CompanyForm
          initialValues={company}
          onSubmit={handleCompanyEditSubmit}
          onClose={() => setIsEditCompanyOpen(false)}
          isLoading={loading}
          submitLabel="Save Changes"
        />
      </DashboardDrawer>

      <AlertDialog
  isOpen={isStatusDialogOpen}
  leastDestructiveRef={cancelStatusRef}
  onClose={closeStatusDialog}
  isCentered
  motionPreset="scale"
>
  <AlertDialogOverlay bg="blackAlpha.600" backdropFilter="blur(6px)" />

  <AlertDialogContent
    borderRadius="3xl"
    overflow="hidden"
    maxW="520px"
    boxShadow="2xl"
    borderWidth="1px"
    borderColor={borderColor}
  >
    <Box
      px={6}
      py={5}
      bg={company?.is_active ? dialogHeaderDangerBg : dialogHeaderSuccessBg}
      borderBottomWidth="1px"
      borderColor={borderColor}
    >
      <HStack spacing={4} align="center">
        <Flex
          w="46px"
          h="46px"
          rounded="2xl"
          align="center"
          justify="center"
          bg={company?.is_active ? dialogIconDangerBg : dialogIconSuccessBg}
          color={company?.is_active ? "red.500" : "green.500"}
        >
          {company?.is_active ? (
            <FiLock size={22} />
          ) : (
            <FiUnlock size={22} />
          )}
        </Flex>

        <Box>
          <AlertDialogHeader p={0} fontSize="xl" fontWeight="800" color={headingColor}>
            {company?.is_active ? "Deactivate Access" : "Activate Access"}
          </AlertDialogHeader>

          <Text fontSize="sm" color={mutedText} mt={1}>
            Choose what should be affected for{" "}
            <Text as="span" fontWeight="700" color={headingColor}>
              {company?.company_name}
            </Text>
          </Text>
        </Box>
      </HStack>
    </Box>

    <AlertDialogBody px={6} py={5} bg={cardBg}>
      <RadioGroup
        value={statusActionScope}
        onChange={(value) => setStatusActionScope(value as CompanyStatusScope)}
      >
        <VStack align="stretch" spacing={3}>
          <Box
            as="label"
            cursor="pointer"
            borderWidth="1px"
            borderColor={
              statusActionScope === "company_admin"
                ? company?.is_active
                  ? "red.300"
                  : "green.300"
                : borderColor
            }
            borderRadius="2xl"
            p={4}
            bg={
              statusActionScope === "company_admin"
                ? company?.is_active
                  ? dialogActiveDangerBg
                  : dialogActiveSuccessBg
                : dialogOptionBg
            }
            boxShadow={
              statusActionScope === "company_admin"
                ? "0 10px 25px rgba(0,0,0,0.08)"
                : "sm"
            }
            transition="all 0.2s ease"
            _hover={{
              transform: "translateY(-2px)",
              boxShadow: "md",
              borderColor: company?.is_active ? "red.300" : "green.300",
            }}
          >
            <HStack spacing={4} align="center">
              <Flex
                w="42px"
                h="42px"
                rounded="xl"
                align="center"
                justify="center"
                bg={subtleBg}
                color={company?.is_active ? "red.500" : "green.500"}
                boxShadow="sm"
              >
                <FiShield size={20} />
              </Flex>

              <Box flex="1">
                <Text fontWeight="800" fontSize="md" color={headingColor}>
                  {companyStatusActionLabel} Admin Access
                </Text>
                <Text fontSize="sm" color={mutedText} mt={1}>
                  Only company admin activity will be updated.
                </Text>
              </Box>

              <Radio
                value="company_admin"
                colorScheme={company?.is_active ? "red" : "green"}
              />
            </HStack>
          </Box>

          <Box
            as="label"
            cursor="pointer"
            borderWidth="1px"
            borderColor={
              statusActionScope === "all_users"
                ? company?.is_active
                  ? "red.300"
                  : "green.300"
                : borderColor
            }
            borderRadius="2xl"
            p={4}
            bg={
              statusActionScope === "all_users"
                ? company?.is_active
                  ? dialogActiveDangerBg
                  : dialogActiveSuccessBg
                : dialogOptionBg
            }
            boxShadow={
              statusActionScope === "all_users"
                ? "0 10px 25px rgba(0,0,0,0.08)"
                : "sm"
            }
            transition="all 0.2s ease"
            _hover={{
              transform: "translateY(-2px)",
              boxShadow: "md",
              borderColor: company?.is_active ? "red.300" : "green.300",
            }}
          >
            <HStack spacing={4} align="center">
              <Flex
                w="42px"
                h="42px"
                rounded="xl"
                align="center"
                justify="center"
                bg={subtleBg}
                color={company?.is_active ? "red.500" : "green.500"}
                boxShadow="sm"
              >
                <FiUsers size={20} />
              </Flex>

              <Box flex="1">
                <Text fontWeight="800" fontSize="md" color={headingColor}>
                  {companyStatusActionLabel} Everyone
                </Text>
                <Text fontSize="sm" color={mutedText} mt={1}>
                  Apply this action to all users in this company.
                </Text>
              </Box>

              <Radio
                value="all_users"
                colorScheme={company?.is_active ? "red" : "green"}
              />
            </HStack>
          </Box>
        </VStack>
      </RadioGroup>

      <Box
        mt={5}
        px={4}
        py={3}
        borderRadius="2xl"
        bg={statusActionScope === "all_users" ? dialogWarningAlertBg : dialogWarningInfoBg}
        borderWidth="1px"
        borderColor={statusActionScope === "all_users" ? "orange.300" : "blue.300"}
      >
        <HStack spacing={3} align="start">
          <Box color={statusActionScope === "all_users" ? "orange.500" : "blue.500"} mt="2px">
            {statusActionScope === "all_users" ? (
              <FiAlertTriangle size={18} />
            ) : (
              <FiInfo size={18} />
            )}
          </Box>

          <Text fontSize="sm" color={headingColor} fontWeight="500">
            {statusActionScope === "all_users"
              ? "This will affect admins, managers, and employees."
              : "Only company admin access will be changed."}
          </Text>
        </HStack>
      </Box>
    </AlertDialogBody>

    <AlertDialogFooter
      px={6}
      py={4}
      bg={dialogFooterBg}
      borderTopWidth="1px"
      borderColor={borderColor}
    >
      <Button
        ref={cancelStatusRef}
        onClick={closeStatusDialog}
        variant="ghost"
        borderRadius="xl"
      >
        Cancel
      </Button>

      <Button
        colorScheme={company?.is_active ? "red" : "green"}
        ml={3}
        borderRadius="xl"
        leftIcon={company?.is_active ? <FiLock /> : <FiUnlock />}
        onClick={handleCompanyStatusToggle}
        isLoading={loading}
        px={6}
        boxShadow="md"
        _hover={{
          transform: "translateY(-1px)",
          boxShadow: "lg",
        }}
        transition="all 0.2s ease"
      >
        {company?.is_active ? "Deactivate" : "Activate"}
      </Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
      
    </Box>
  );
};

export default CompanyAdminWorkspace;
