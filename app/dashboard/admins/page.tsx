"use client";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";

import {
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  VStack,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiArrowRight,
  FiBriefcase,
  FiGlobe,
  FiLayers,
  FiList,
  FiMail,
  FiPlus,
  FiSearch,
  FiShield,
  FiTable,
  FiUsers,
} from "react-icons/fi";
import { readFileAsBase64 } from "../../config/utils/utils";
import PermissionGate from "@/app/component/common/PermissionGate";
import { getApiErrorMessage } from "../../config/utils/apiError";
import stores from "../../store/stores";
import CompanyAdminWorkspace from "./component/CompanyAdminWorkspace";
import CompanyForm from "./component/CompanyForm";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import {
  V2PageHeader,
  V2StatCard,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import MobileCompaniesScreen from "@/app/component/superadmin/mobile/MobileCompaniesScreen";
import { useIsSuperadminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const DirectoryPage = observer(() => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const role = String(stores.auth.role || stores.auth.user?.role || "").toLowerCase();
  const selectedCompanyId = searchParams.get("company") || "";
  const isMobileApp = useIsSuperadminMobile();

  const t = useSuperadminV2Tokens();
  const tableRowHoverBg = useColorModeValue("blue.50", "whiteAlpha.50");
  const codePillBg = useColorModeValue("gray.100", "whiteAlpha.100");

  const showToast = useCallback(
    (options: any) =>
      toast({
        position: "top-right",
        isClosable: true,
        ...options,
      }),
    [toast]
  );

  const {
    companyStore: { createCompany, getManagedCompanies, companies },
  } = stores;

  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [viewMode, setViewMode] = useState<"table" | "list">("table");
  const [isCompanyDrawerOpen, setIsCompanyDrawerOpen] = useState(false);

  const refreshCompanies = async () => {
    return getManagedCompanies();
  };

  useEffect(() => {
    refreshCompanies().catch((err: any) => {
      showToast({
        title: "Unable to load companies",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 4000,
      });
    });
  }, [showToast]);

  const filteredCompanies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return (companies.data || []).filter((company: any) => {
      const isActive = company.is_active !== false;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;
      if (!query) return true;

      return [
        company.company_name,
        company.companyCode,
        company.companyType,
        company.tenantSlug,
        company.companyEmail,
      ]
        .filter(Boolean)
        .some((value: string) => String(value).toLowerCase().includes(query));
    });
  }, [companies.data, searchQuery, statusFilter]);

  const totals = useMemo(() => {
    const items = companies.data || [];
    const activeCount = items.filter((c: any) => c.is_active !== false).length;
    const inactiveCount = items.length - activeCount;
    const admins = items.reduce((sum: number, item: any) => sum + (item.adminCount || 0), 0);
    const activeAdmins = items.reduce((sum: number, item: any) => sum + (item.activeAdminCount || 0), 0);
    return {
      companies: items.length,
      activeCount,
      inactiveCount,
      admins,
      activeAdmins,
      adminCoveragePct: admins > 0 ? Math.round((activeAdmins / admins) * 100) : 0,
      activeTenantPct: items.length > 0 ? Math.round((activeCount / items.length) * 100) : 0,
    };
  }, [companies.data]);

  const selectedCompany = useMemo(
    () => (companies.data || []).find((company: any) => company._id === selectedCompanyId) || null,
    [companies.data, selectedCompanyId]
  );

  const openCompanyWorkspace = (companyId: string) => {
    router.push(`/dashboard/companies?company=${companyId}`);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0 });
    }
  }, [selectedCompanyId]);

  const closeCompanyWorkspace = () => {
    router.push("/dashboard/companies");
  };

  const handleCreateCompany = async (values: any) => {
    try {
      setLoading(true);
      const payload: any = {
        ...values,
        tenantSlug: values.tenantSlug || values.company_name,
      };

      const logoFile = values?.logo?.file;
      if (logoFile && !Array.isArray(logoFile)) {
        const buffer = await readFileAsBase64(logoFile);
        payload.logo = {
          buffer,
          filename: logoFile.name,
          type: logoFile.type,
        };
      } else {
        delete payload.logo;
      }

      const response: any = await createCompany(payload);
      const responseData = response?.data?.data;
      const createdCompany = responseData?.company || responseData;
      const setup = responseData?.setup || null;
      const setupLinkCopied =
        setup?.emailSent === false &&
        setup?.setupUrl &&
        typeof navigator !== "undefined"
          ? await navigator.clipboard.writeText(setup.setupUrl).then(() => true).catch(() => false)
          : false;

      await refreshCompanies();
      setIsCompanyDrawerOpen(false);
      showToast({
        title: responseData?.admin ? "Company and admin created" : "Company created",
        description:
          setup?.emailSent === false && setup?.setupUrl
            ? setupLinkCopied
              ? "SMTP did not send the admin setup email, so the setup link was copied to clipboard."
              : `Admin setup link: ${setup.setupUrl}`
            : response?.data?.message || `${values.company_name} is ready.`,
        status: "success",
        duration: setup?.emailSent === false ? 9000 : 4000,
      });

      if (createdCompany?._id) {
        openCompanyWorkspace(createdCompany._id);
      }
    } catch (err: any) {
      showToast({
        title: "Failed to create company",
        description: getApiErrorMessage(err, "Please review the form and try again."),
        status: "error",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  if (selectedCompanyId && companies.loading && !selectedCompany) {
    return (
      <Flex minH="60vh" justify="center" align="center">
        <Spinner size="xl" thickness="4px" speed="0.65s" color="blue.500" />
      </Flex>
    );
  }

  if (selectedCompanyId && selectedCompany) {
    return (
      <CompanyAdminWorkspace
        company={selectedCompany}
        onBack={closeCompanyWorkspace}
        onCompanyRefresh={refreshCompanies}
      />
    );
  }

  if (isMobileApp) {
    return (
      <PermissionGate
        allowed={role === "superadmin"}
        title="Companies module is restricted"
        description="Only Super Admins can access company management."
        fallbackHref="/dashboard"
      >
        <MobileCompaniesScreen
          companies={companies.data || []}
          loading={Boolean(companies.loading)}
          creating={loading}
          totals={totals}
          isDrawerOpen={isCompanyDrawerOpen}
          onOpenDrawer={() => setIsCompanyDrawerOpen(true)}
          onCloseDrawer={() => setIsCompanyDrawerOpen(false)}
          onCreateCompany={handleCreateCompany}
          onOpenCompany={openCompanyWorkspace}
          onRefresh={() => { refreshCompanies().catch(() => undefined); }}
        />
      </PermissionGate>
    );
  }

  return (
    <PermissionGate
      allowed={role === "superadmin"}
      title="Companies module is restricted"
      description="Only Super Admins can access company management."
      fallbackHref="/dashboard"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 3, md: 3.5 }} maxW="1520px" mx="auto">
          <V2PageHeader
            eyebrow="Tenant Directory"
            titlePrefix="Company"
            titleHighlight="Management"
            subtitle="Create tenant companies, manage company admins, and control company access."
            icon={FiBriefcase}
            actions={
              <Button
                size="sm"
                h="38px"
                colorScheme="blue"
                bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                _hover={{
                  opacity: 0.94,
                  transform: "translateY(-1px)",
                  boxShadow: t.heroIconShadow,
                }}
                borderRadius="full"
                leftIcon={<FiPlus />}
                onClick={() => setIsCompanyDrawerOpen(true)}
                transition="all 0.2s"
                flexShrink={0}
                px={4}
              >
                New Company
              </Button>
            }
          />

          {/* Compact 3-Column KPI Strip */}
          <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 3.5 }}>
            <V2StatCard
              label="Companies"
              value={totals.companies}
              detail="Registered tenant organizations"
              icon={FiBriefcase}
              accent="blue"
              progressValue={totals.activeTenantPct}
              badgeText={`${totals.activeTenantPct}% Active`}
            />
            <V2StatCard
              label="Company Admins"
              value={totals.admins}
              detail="Assigned tenant administrators"
              icon={FiUsers}
              accent="purple"
            />
            <V2StatCard
              label="Active Admins"
              value={totals.activeAdmins}
              detail="Currently enabled admin accounts"
              icon={FiShield}
              accent="teal"
              progressValue={totals.adminCoveragePct}
              badgeText={`${totals.adminCoveragePct}% Ready`}
            />
          </SimpleGrid>

          {/* Unified Enterprise Tenant Directory Card */}
          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="18px"
            overflow="hidden"
            boxShadow={t.cardShadow}
            minW={0}
          >
            {/* Integrated Toolbar */}
            <Flex
              px={{ base: 4, md: 5 }}
              py={3.5}
              borderBottomWidth="1px"
              borderColor={t.borderColor}
              justify="space-between"
              align={{ base: "stretch", lg: "center" }}
              gap={3}
              direction={{ base: "column", lg: "row" }}
            >
              <Flex
                gap={3}
                direction={{ base: "column", sm: "row" }}
                align={{ base: "stretch", sm: "center" }}
                flex="1"
                minW={0}
              >
                <InputGroup size="sm" maxW={{ base: "100%", sm: "310px" }}>
                  <InputLeftElement pointerEvents="none" h="36px">
                    <Icon as={FiSearch} color={t.mutedColor} />
                  </InputLeftElement>
                  <Input
                    h="36px"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, code, domain, email..."
                    borderRadius="full"
                    bg={t.subtleSurfaceBg}
                    border="1px solid"
                    borderColor={t.borderColor}
                    _hover={{ borderColor: "blue.400" }}
                    _focus={{
                      bg: t.surfaceBg,
                      borderColor: "blue.500",
                      boxShadow: "0 0 0 3px rgba(59,130,246,0.16)",
                    }}
                    transition="all 0.2s"
                  />
                </InputGroup>

                <HStack
                  spacing={1}
                  bg={t.subtleSurfaceBg}
                  p={1}
                  borderRadius="full"
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  w={{ base: "fit-content", sm: "auto" }}
                >
                  {(["all", "active", "inactive"] as const).map((status) => {
                    const count =
                      status === "all"
                        ? totals.companies
                        : status === "active"
                          ? totals.activeCount
                          : totals.inactiveCount;
                    return (
                      <Button
                        key={status}
                        size="xs"
                        h="26px"
                        borderRadius="full"
                        px={3}
                        textTransform="capitalize"
                        variant={statusFilter === status ? "solid" : "ghost"}
                        colorScheme={statusFilter === status ? "blue" : "gray"}
                        onClick={() => setStatusFilter(status)}
                      >
                        {status} ({count})
                      </Button>
                    );
                  })}
                </HStack>
              </Flex>

              <HStack spacing={3} justify={{ base: "space-between", lg: "flex-end" }} flexShrink={0}>
                <Text fontSize="xs" color={t.mutedColor} fontWeight="700">
                  {filteredCompanies.length} {filteredCompanies.length === 1 ? "company" : "companies"}
                </Text>

                <HStack
                  display={{ base: "none", lg: "flex" }}
                  spacing={1}
                  bg={t.subtleSurfaceBg}
                  p={1}
                  borderRadius="full"
                  borderWidth="1px"
                  borderColor={t.borderColor}
                >
                  <Button
                    size="xs"
                    h="26px"
                    borderRadius="full"
                    px={3}
                    leftIcon={<FiTable />}
                    variant={viewMode === "table" ? "solid" : "ghost"}
                    colorScheme={viewMode === "table" ? "blue" : "gray"}
                    onClick={() => setViewMode("table")}
                  >
                    Table
                  </Button>
                  <Button
                    size="xs"
                    h="26px"
                    borderRadius="full"
                    px={3}
                    leftIcon={<FiList />}
                    variant={viewMode === "list" ? "solid" : "ghost"}
                    colorScheme={viewMode === "list" ? "blue" : "gray"}
                    onClick={() => setViewMode("list")}
                  >
                    Compact
                  </Button>
                </HStack>
              </HStack>
            </Flex>

            {companies.loading ? (
              <Flex py={16} justify="center" align="center" direction="column" gap={3}>
                <Spinner size="lg" thickness="3px" speed="0.65s" color="blue.500" />
                <Text color={t.mutedColor} fontSize="sm" fontWeight="600">
                  Loading directory...
                </Text>
              </Flex>
            ) : !filteredCompanies.length ? (
              <Flex direction="column" align="center" justify="center" p={10} textAlign="center" minH="260px">
                <Flex
                  w="60px"
                  h="60px"
                  bg={t.pillBg}
                  color={t.pillColor}
                  borderRadius="18px"
                  align="center"
                  justify="center"
                  mb={4}
                >
                  <Icon as={FiSearch} boxSize={6} />
                </Flex>
                <Text fontWeight="800" fontSize="lg" color={t.headingColor}>
                  No companies found
                </Text>
                <Text mt={1.5} color={t.mutedColor} maxW="md" fontSize="sm">
                  No companies match the current search or status filter. Adjust your filter or create a new company.
                </Text>
                <Button
                  mt={5}
                  size="sm"
                  colorScheme="blue"
                  variant="outline"
                  borderRadius="full"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  leftIcon={<FiSearch />}
                >
                  Clear Filters
                </Button>
              </Flex>
            ) : (
              <>
                {/* Desktop Professional Data Table (lg+ when Table selected) */}
                {viewMode === "table" && (
                  <Box display={{ base: "none", lg: "block" }}>
                    <TableContainer>
                      <Table size="md">
                        <Thead bg={t.tableHeadBg}>
                          <Tr>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Organization</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Workspace / Domain</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Contact</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Structure</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Status</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em" textAlign="right">Workspace</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {filteredCompanies.map((company: any) => {
                            const isActive = company.is_active !== false;
                            const brandColor = company?.primaryThemeColor || t.accentHex;
                            return (
                              <Tr
                                key={company._id}
                                _hover={{ bg: tableRowHoverBg }}
                                cursor="pointer"
                                onClick={() => openCompanyWorkspace(company._id)}
                                transition="background 0.15s ease"
                              >
                                <Td py={3.5} borderColor={t.subtleBorderColor}>
                                  <HStack spacing={3}>
                                    <Box w="3.5px" h="36px" borderRadius="full" bg={brandColor} flexShrink={0} />
                                    <PrivateAvatar
                                      size="sm"
                                      name={company.company_name}
                                      src={company?.logo?.url}
                                      bgGradient={`linear(135deg, ${brandColor}, #7C3AED)`}
                                      color="white"
                                      borderRadius="10px"
                                      fontWeight="700"
                                    />
                                    <Box minW={0}>
                                      <Tooltip label={company.company_name} placement="top" hasArrow>
                                        <Text fontWeight="700" fontSize="sm" color={t.headingColor} noOfLines={1}>
                                          {company.company_name}
                                        </Text>
                                      </Tooltip>
                                      <HStack spacing={2} mt={0.5}>
                                        <Badge
                                          colorScheme={company.companyType === "school" ? "purple" : "blue"}
                                          variant="subtle"
                                          borderRadius="full"
                                          fontSize="9px"
                                          px={2}
                                          textTransform="capitalize"
                                        >
                                          {company.companyType || "Company"}
                                        </Badge>
                                        <Text fontSize="11px" color={t.mutedColor} fontFamily="mono" fontWeight="600">
                                          #{company.companyCode || "—"}
                                        </Text>
                                      </HStack>
                                    </Box>
                                  </HStack>
                                </Td>
                                <Td py={3.5} borderColor={t.subtleBorderColor}>
                                  {(() => {
                                    const fullUrl = company.tenantUrl || company.customDomain || "";
                                    const fallbackSlug = company.tenantSlug || "";
                                    const displayDomain = fullUrl
                                      ? String(fullUrl).replace(/^https?:\/\//i, "").replace(/\/+$/, "")
                                      : fallbackSlug
                                      ? `${fallbackSlug} (slug)`
                                      : "—";
                                    const tooltipText = fullUrl
                                      ? String(fullUrl)
                                      : fallbackSlug
                                      ? `Tenant slug: ${fallbackSlug} (no custom domain configured)`
                                      : "No domain configured";
                                    return (
                                      <Tooltip label={tooltipText} hasArrow isDisabled={!fullUrl && !fallbackSlug}>
                                        <HStack spacing={1.5} color={t.bodyColor} maxW="240px" cursor={fullUrl || fallbackSlug ? "help" : "default"}>
                                          <Icon as={FiGlobe} color="blue.400" boxSize="13px" flexShrink={0} />
                                          <Text fontSize="xs" fontWeight="600" isTruncated>
                                            {displayDomain}
                                          </Text>
                                        </HStack>
                                      </Tooltip>
                                    );
                                  })()}
                                </Td>
                                <Td py={3.5} borderColor={t.subtleBorderColor}>
                                  <Box maxW="210px">
                                    <Tooltip label={company.companyEmail || "No email"} hasArrow isDisabled={!company.companyEmail}>
                                      <HStack spacing={1.5} color={t.bodyColor} cursor={company.companyEmail ? "help" : "default"}>
                                        <Icon as={FiMail} color="purple.400" boxSize="12px" flexShrink={0} />
                                        <Text fontSize="xs" fontWeight="600" isTruncated>
                                          {company.companyEmail || "—"}
                                        </Text>
                                      </HStack>
                                    </Tooltip>
                                    {company.mobileNo && (
                                      <Text fontSize="11px" color={t.mutedColor} mt={0.5} pl="18px">
                                        {company.mobileNo}
                                      </Text>
                                    )}
                                  </Box>
                                </Td>
                                <Td py={3.5} borderColor={t.subtleBorderColor}>
                                  <HStack spacing={2} align="center">
                                    <Badge
                                      bg={codePillBg}
                                      color={t.headingColor}
                                      borderRadius="full"
                                      px={2.5}
                                      h="24px"
                                      minW="74px"
                                      display="inline-flex"
                                      alignItems="center"
                                      justifyContent="center"
                                      fontSize="11px"
                                      fontWeight="700"
                                      sx={{ fontVariantNumeric: "tabular-nums" }}
                                    >
                                      {company.adminCount || 0} admin{(company.adminCount || 0) === 1 ? "" : "s"}
                                    </Badge>
                                    <Badge
                                      bg={codePillBg}
                                      color={t.mutedColor}
                                      borderRadius="full"
                                      px={2.5}
                                      h="24px"
                                      minW="68px"
                                      display="inline-flex"
                                      alignItems="center"
                                      justifyContent="center"
                                      fontSize="11px"
                                      fontWeight="600"
                                      sx={{ fontVariantNumeric: "tabular-nums" }}
                                    >
                                      {company.departments?.length || 0} dept{(company.departments?.length || 0) === 1 ? "" : "s"}
                                    </Badge>
                                  </HStack>
                                </Td>
                                <Td py={3.5} borderColor={t.subtleBorderColor}>
                                  <Badge
                                    colorScheme={isActive ? "green" : "gray"}
                                    variant="subtle"
                                    borderRadius="full"
                                    px={2.5}
                                    h="24px"
                                    minW="76px"
                                    fontSize="xs"
                                    display="inline-flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    gap={1.5}
                                  >
                                    <Box w="6px" h="6px" borderRadius="full" bg={isActive ? "green.400" : "gray.400"} />
                                    {isActive ? "Active" : "Inactive"}
                                  </Badge>
                                </Td>
                                <Td py={3.5} textAlign="right" borderColor={t.subtleBorderColor}>
                                  <Button
                                    size="xs"
                                    variant="subtle"
                                    colorScheme="blue"
                                    borderRadius="full"
                                    px={3.5}
                                    h="30px"
                                    rightIcon={<FiArrowRight />}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openCompanyWorkspace(company._id);
                                    }}
                                  >
                                    Manage
                                  </Button>
                                </Td>
                              </Tr>
                            );
                          })}
                        </Tbody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {/* Compact List View (Always active on Mobile/Tablet < lg, or when Compact chosen on Desktop) */}
                <VStack
                  display={viewMode === "list" ? "flex" : { base: "flex", lg: "none" }}
                  spacing={0}
                  align="stretch"
                  divider={<Divider borderColor={t.subtleBorderColor} />}
                >
                  {filteredCompanies.map((company: any) => {
                    const isActive = company.is_active !== false;
                    const brandColor = company?.primaryThemeColor || t.accentHex;
                    return (
                      <Flex
                        key={company._id}
                        px={{ base: 3.5, md: 5 }}
                        py={3.5}
                        align={{ base: "flex-start", sm: "center" }}
                        justify="space-between"
                        direction={{ base: "column", sm: "row" }}
                        gap={3}
                        borderLeftWidth="4px"
                        borderLeftColor={brandColor}
                        _hover={{ bg: t.hoverSurfaceBg }}
                        transition="background 0.15s ease"
                        cursor="pointer"
                        onClick={() => openCompanyWorkspace(company._id)}
                        minW={0}
                      >
                        <HStack spacing={3} minW={0} flex="1" w="full">
                          <PrivateAvatar
                            size="md"
                            name={company.company_name}
                            src={company?.logo?.url}
                            bgGradient={`linear(135deg, ${brandColor}, #7C3AED)`}
                            color="white"
                            fontWeight="bold"
                            borderRadius="12px"
                            flexShrink={0}
                          />
                          <Box minW={0} flex="1">
                            <HStack spacing={2} flexWrap="wrap" align="center">
                              <Text fontSize="sm" fontWeight="800" color={t.headingColor} noOfLines={1}>
                                {company.company_name}
                              </Text>
                              <Badge
                                colorScheme={company.companyType === "school" ? "purple" : "blue"}
                                variant="subtle"
                                borderRadius="full"
                                px={2}
                                py={0.5}
                                textTransform="capitalize"
                                fontSize="9px"
                                fontWeight="800"
                              >
                                {company.companyType || "Company"}
                              </Badge>
                              <Text fontSize="11px" color={t.mutedColor} fontFamily="mono" fontWeight="700">
                                #{company.companyCode || "—"}
                              </Text>
                            </HStack>

                            <Flex mt={1.5} gap={{ base: 2, md: 4 }} flexWrap="wrap" align="center" fontSize="xs" color={t.mutedColor}>
                              {(() => {
                                const fullUrl = company.tenantUrl || company.customDomain || "";
                                const fallbackSlug = company.tenantSlug || "";
                                const displayDomain = fullUrl
                                  ? String(fullUrl).replace(/^https?:\/\//i, "").replace(/\/+$/, "")
                                  : fallbackSlug
                                  ? `${fallbackSlug} (slug)`
                                  : "No domain";
                                const tooltipText = fullUrl
                                  ? String(fullUrl)
                                  : fallbackSlug
                                  ? `Tenant slug: ${fallbackSlug} (no custom domain configured)`
                                  : "No domain configured";
                                return (
                                  <Tooltip label={tooltipText} hasArrow isDisabled={!fullUrl && !fallbackSlug}>
                                    <HStack spacing={1.5} minW={0} maxW={{ base: "full", md: "260px" }} cursor={fullUrl || fallbackSlug ? "help" : "default"}>
                                      <Icon as={FiGlobe} color="blue.400" boxSize="12px" flexShrink={0} />
                                      <Text noOfLines={1} fontWeight="500">
                                        {displayDomain}
                                      </Text>
                                    </HStack>
                                  </Tooltip>
                                );
                              })()}
                              <Tooltip label={company.companyEmail || company.mobileNo || "No email"} hasArrow isDisabled={!(company.companyEmail || company.mobileNo)}>
                                <HStack spacing={1.5} minW={0} maxW={{ base: "full", md: "220px" }} cursor={company.companyEmail || company.mobileNo ? "help" : "default"}>
                                  <Icon as={FiMail} color="purple.400" boxSize="12px" flexShrink={0} />
                                  <Text noOfLines={1} fontWeight="500">
                                    {company.companyEmail || company.mobileNo || "No email"}
                                  </Text>
                                </HStack>
                              </Tooltip>
                              <HStack spacing={1.5}>
                                <Icon as={FiLayers} boxSize="12px" />
                                <Text fontWeight="600" sx={{ fontVariantNumeric: "tabular-nums" }}>
                                  {company.departments?.length || 0} dept{(company.departments?.length || 0) === 1 ? "" : "s"}
                                </Text>
                              </HStack>
                            </Flex>
                          </Box>
                        </HStack>

                        <HStack
                          spacing={2.5}
                          w={{ base: "full", sm: "auto" }}
                          justify={{ base: "space-between", sm: "flex-end" }}
                          flexShrink={0}
                        >
                          <HStack spacing={2} align="center">
                            <Badge
                              bg={codePillBg}
                              color={t.bodyColor}
                              borderRadius="full"
                              px={2.5}
                              h="24px"
                              minW="74px"
                              display="inline-flex"
                              alignItems="center"
                              justifyContent="center"
                              fontSize="11px"
                              fontWeight="700"
                              sx={{ fontVariantNumeric: "tabular-nums" }}
                            >
                              {company.adminCount || 0} admin{(company.adminCount || 0) === 1 ? "" : "s"}
                            </Badge>
                            <Badge
                              colorScheme={isActive ? "green" : "gray"}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              h="24px"
                              minW="76px"
                              fontSize="11px"
                              fontWeight="700"
                              display="inline-flex"
                              alignItems="center"
                              justifyContent="center"
                              gap={1.5}
                            >
                              <Box w="6px" h="6px" borderRadius="full" bg={isActive ? "green.400" : "gray.400"} />
                              {isActive ? "Active" : "Inactive"}
                            </Badge>
                          </HStack>

                          <Button
                            size="xs"
                            h="32px"
                            px={3.5}
                            borderRadius="full"
                            colorScheme="blue"
                            variant="outline"
                            rightIcon={<FiArrowRight />}
                            onClick={(e) => {
                              e.stopPropagation();
                              openCompanyWorkspace(company._id);
                            }}
                          >
                            Manage
                          </Button>
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              </>
            )}
          </Box>
        </Stack>

        <DashboardDrawer
          isOpen={isCompanyDrawerOpen}
          onClose={() => setIsCompanyDrawerOpen(false)}
          titlePrefix="Add"
          titleSuffix="Company"
          subtitle="Create a new tenant workspace"
          badgeLabel="Company"
          footerContent={
            <Flex gap={3} w="100%" justify="flex-end" flexWrap="wrap">
              <Button
                size="md"
                variant="outline"
                onClick={() => setIsCompanyDrawerOpen(false)}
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
                bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                _hover={{ opacity: 0.94 }}
                isLoading={loading}
                borderRadius="xl"
                fontWeight="700"
                px={6}
                flex={{ base: 1, sm: "0 0 auto" }}
                minW={{ sm: "168px" }}
              >
                Create Company
              </Button>
            </Flex>
          }
        >
          <CompanyForm
            onSubmit={handleCreateCompany}
            onClose={() => setIsCompanyDrawerOpen(false)}
            isLoading={loading}
            simpleCreate
          />
        </DashboardDrawer>
      </Box>
    </PermissionGate>
  );
});

export default DirectoryPage;
