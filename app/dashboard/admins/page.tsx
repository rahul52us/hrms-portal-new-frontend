"use client";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Grid,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Tooltip,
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
  FiMail,
  FiPlus,
  FiSearch,
  FiShield,
  FiUsers,
} from "react-icons/fi";
import { readFileAsBase64 } from "../../config/utils/utils";
import PermissionGate from "@/app/component/common/PermissionGate";
import { getApiErrorMessage } from "../../config/utils/apiError";
import stores from "../../store/stores";
import CompanyAdminWorkspace from "./component/CompanyAdminWorkspace";
import CompanyForm from "./component/CompanyForm";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { PageBanner } from "@/app/component/common/PageBanner/PageBanner";

const getMonogram = (name?: string) => {
  if (!name?.trim()) return "CO";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

const DirectoryPage = observer(() => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const role = String(stores.auth.role || stores.auth.user?.role || "").toLowerCase();
  const selectedCompanyId = searchParams.get("company") || "";

  // Modern Color Palette Definitions
  const pageBg = useColorModeValue("gray.50", "#0B111C");
  const surfaceBg = useColorModeValue("white", "#131A26");
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.150");
  const mutedText = useColorModeValue("gray.500", "gray.400");
  const headingText = useColorModeValue("gray.800", "white");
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
    return {
      companies: items.length,
      admins: items.reduce((sum: number, item: any) => sum + (item.adminCount || 0), 0),
      activeAdmins: items.reduce((sum: number, item: any) => sum + (item.activeAdminCount || 0), 0),
    };
  }, [companies.data]);

  const selectedCompany = useMemo(
    () => (companies.data || []).find((company: any) => company._id === selectedCompanyId) || null,
    [companies.data, selectedCompanyId]
  );

  const openCompanyWorkspace = (companyId: string) => {
    router.push(`/dashboard/companies?company=${companyId}`);
  };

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
      <Flex minH="60vh" justify="center" align="center" bg={pageBg}>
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

  return (
    <PermissionGate
      allowed={role === "superadmin"}
      title="Companies module is restricted"
      description="Only Super Admins can access company management."
      fallbackHref="/dashboard"
    >
      <Box w="full" transition="all 0.3s ease">
      <Stack spacing={6} maxW="1500px" mx="auto">

        {/* Elegant Header Section */}
        <PageBanner
          titlePrefix="Company"
          titleHighlight="Management"
          subtitle="Create tenant companies, manage company admins, and control company access."
          icon={FiBriefcase}
          statLabel={`${totals.companies} ${totals.companies === 1 ? "Company" : "Companies"}`}
          statIcon={FiBriefcase}
          colorScheme="blue"
          showBackButton={false}
        />

        {/* Modern Compact Stat Cards */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="2xl"
            p={{ base: 4, md: 5 }}
            shadow="sm"
            position="relative"
            overflow="hidden"
            _hover={{ shadow: "md", transform: "translateY(-2px)", borderColor: "blue.300" }}
            transition="all 0.2s"
          >
            <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, blue.500, cyan.400)" />
            <HStack justify="space-between" align="center">
              <Box>
                <Text fontSize="xs" fontWeight="700" color={mutedText} textTransform="uppercase" letterSpacing="wider">
                  Companies
                </Text>
                <Text mt={1} fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={headingText} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {totals.companies}
                </Text>
              </Box>
              <Flex bg="blue.50" color="blue.600" _dark={{ bg: "whiteAlpha.100", color: "blue.300" }} p={2.5} borderRadius="xl">
                <Icon as={FiBriefcase} boxSize={5} />
              </Flex>
            </HStack>
          </Box>

          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="2xl"
            p={{ base: 4, md: 5 }}
            shadow="sm"
            position="relative"
            overflow="hidden"
            _hover={{ shadow: "md", transform: "translateY(-2px)", borderColor: "purple.300" }}
            transition="all 0.2s"
          >
            <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, purple.500, pink.400)" />
            <HStack justify="space-between" align="center">
              <Box>
                <Text fontSize="xs" fontWeight="700" color={mutedText} textTransform="uppercase" letterSpacing="wider">
                  Company Admins
                </Text>
                <Text mt={1} fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={headingText} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {totals.admins}
                </Text>
              </Box>
              <Flex bg="purple.50" color="purple.600" _dark={{ bg: "whiteAlpha.100", color: "purple.300" }} p={2.5} borderRadius="xl">
                <Icon as={FiUsers} boxSize={5} />
              </Flex>
            </HStack>
          </Box>

          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="2xl"
            p={{ base: 4, md: 5 }}
            shadow="sm"
            position="relative"
            overflow="hidden"
            _hover={{ shadow: "md", transform: "translateY(-2px)", borderColor: "teal.300" }}
            transition="all 0.2s"
          >
            <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, teal.500, emerald.400)" />
            <HStack justify="space-between" align="center">
              <Box>
                <Text fontSize="xs" fontWeight="700" color={mutedText} textTransform="uppercase" letterSpacing="wider">
                  Active Admins
                </Text>
                <Text mt={1} fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={headingText} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {totals.activeAdmins}
                </Text>
              </Box>
              <Flex bg="teal.50" color="teal.600" _dark={{ bg: "whiteAlpha.100", color: "teal.300" }} p={2.5} borderRadius="xl">
                <Icon as={FiShield} boxSize={5} />
              </Flex>
            </HStack>
          </Box>
        </SimpleGrid>

        {/* Directory Section */}
        <VStack spacing={5} align="stretch">
          <Flex justify="space-between" align={{ base: "stretch", lg: "center" }} gap={3} direction={{ base: "column", lg: "row" }}>
            <Flex gap={3} direction={{ base: "column", sm: "row" }} align={{ base: "stretch", sm: "center" }} flex="1" minW={0}>
              <InputGroup size="md" maxW={{ base: "100%", sm: "340px" }}>
                <InputLeftElement pointerEvents="none">
                  <Icon as={FiSearch} color="gray.400" />
                </InputLeftElement>
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, code, domain..."
                  borderRadius="full"
                  bg={surfaceBg}
                  border="1px solid"
                  borderColor={borderColor}
                  _hover={{ borderColor: "blue.400", shadow: "sm" }}
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 3px rgba(59,130,246,0.2)" }}
                  transition="all 0.2s"
                />
              </InputGroup>

              <HStack spacing={1.5} bg={surfaceBg} p={1} borderRadius="full" borderWidth="1px" borderColor={borderColor} w={{ base: "fit-content", sm: "auto" }}>
                {(["all", "active", "inactive"] as const).map((status) => (
                  <Button
                    key={status}
                    size="xs"
                    borderRadius="full"
                    px={3}
                    py={1.5}
                    textTransform="capitalize"
                    variant={statusFilter === status ? "solid" : "ghost"}
                    colorScheme={statusFilter === status ? "blue" : "gray"}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </Button>
                ))}
              </HStack>
            </Flex>

            <Flex gap={3} align="center" w={{ base: "full", lg: "auto" }} justify={{ base: "space-between", lg: "flex-end" }}>
              <Text fontSize="sm" color={mutedText} fontWeight="500">
                {filteredCompanies.length} {filteredCompanies.length === 1 ? "company" : "companies"}
              </Text>
              <Button
                size="md"
                colorScheme="blue"
                bgGradient="linear(to-r, blue.500, purple.600)"
                _hover={{
                  bgGradient: "linear(to-r, blue.600, purple.700)",
                  transform: "translateY(-1px)",
                }}
                borderRadius="full"
                leftIcon={<FiPlus />}
                onClick={() => setIsCompanyDrawerOpen(true)}
                transition="all 0.2s"
                flexShrink={0}
                px={5}
              >
                New Company
              </Button>
            </Flex>
          </Flex>

          {companies.loading ? (
            <Flex py={20} justify="center" align="center" direction="column" gap={4}>
              <Spinner size="xl" thickness="4px" speed="0.65s" color="blue.500" />
              <Text color={mutedText} fontWeight="500">Loading directory...</Text>
            </Flex>
          ) : filteredCompanies.length ? (
            <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" }} gap={5}>
              {filteredCompanies.map((company: any) => {
                const isActive = company.is_active !== false;
                return (
                  <Box
                    key={company._id}
                    role="group"
                    bg={surfaceBg}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="2xl"
                    overflow="hidden"
                    shadow="sm"
                    transition="all 0.25s cubic-bezier(0.4, 0, 0.2, 1)"
                    _hover={{
                      borderColor: "blue.400",
                      boxShadow: "lg",
                      transform: "translateY(-3px)",
                    }}
                    cursor="pointer"
                    onClick={() => openCompanyWorkspace(company._id)}
                    position="relative"
                    display="flex"
                    flexDirection="column"
                    h="full"
                  >
                    <Box
                      position="absolute"
                      top={0}
                      left={0}
                      right={0}
                      h="3px"
                      bgGradient="linear(to-r, blue.500, purple.500)"
                      opacity={0.7}
                      _groupHover={{ opacity: 1 }}
                      transition="opacity 0.2s"
                    />

                    <Flex p={5} direction="column" flex="1" justify="space-between">
                      <Box>
                        <HStack align="flex-start" justify="space-between" gap={3} mb={3}>
                          <HStack align="center" spacing={3.5} minW={0} flex="1">
                            <PrivateAvatar
                              size="md"
                              name={company.company_name}
                              src={company?.logo?.url}
                              bgGradient="linear(to-br, blue.500, purple.600)"
                              color="white"
                              fontWeight="bold"
                              borderRadius="xl"
                              shadow="sm"
                              flexShrink={0}
                            />
                            <Box minW={0} flex="1">
                              <Tooltip label={company.company_name} placement="top" hasArrow>
                                <Text fontSize="md" fontWeight="800" color={headingText} noOfLines={1}>
                                  {company.company_name}
                                </Text>
                              </Tooltip>
                              <HStack spacing={2} mt={1} flexWrap="wrap">
                                <Badge
                                  colorScheme={company.companyType === "school" ? "purple" : "blue"}
                                  variant="subtle"
                                  borderRadius="full"
                                  px={2.5}
                                  py={0.5}
                                  textTransform="capitalize"
                                  fontSize="11px"
                                >
                                  {company.companyType || "Company"}
                                </Badge>
                                <Text fontSize="xs" color={mutedText} fontWeight="600" noOfLines={1}>
                                  #{company.companyCode || "—"}
                                </Text>
                              </HStack>
                            </Box>
                          </HStack>

                          <Badge
                            colorScheme={isActive ? "green" : "gray"}
                            variant="subtle"
                            borderRadius="full"
                            px={2.5}
                            py={0.5}
                            fontSize="11px"
                            flexShrink={0}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </Badge>
                        </HStack>

                        <Divider my={3.5} borderColor={borderColor} />

                        <VStack spacing={2.5} align="stretch" mb={5}>
                          <HStack spacing={2.5} color={mutedText} w="full" minW={0}>
                            <Icon as={FiGlobe} color="blue.400" boxSize="14px" flexShrink={0} />
                            <Text fontSize="sm" fontWeight="500" noOfLines={1}>
                              {company.tenantUrl || company.customDomain || company.tenantSlug || "No domain configured"}
                            </Text>
                          </HStack>

                          <HStack spacing={2.5} color={mutedText} w="full" minW={0}>
                            <Icon as={FiMail} color="purple.400" boxSize="14px" flexShrink={0} />
                            <Text fontSize="sm" fontWeight="500" noOfLines={1}>
                              {company.companyEmail || company.mobileNo || "No contact email"}
                            </Text>
                          </HStack>

                          <HStack spacing={4} color={mutedText} fontSize="xs" fontWeight="600" pt={0.5}>
                            <HStack spacing={1.5}>
                              <Icon as={FiUsers} boxSize="13px" />
                              <Text>{company.adminCount || 0} admin{(company.adminCount || 0) === 1 ? "" : "s"}</Text>
                            </HStack>
                            {company.departments && company.departments.length > 0 && (
                              <HStack spacing={1.5}>
                                <Icon as={FiLayers} boxSize="13px" />
                                <Text>
                                  {company.departments.length} dept{company.departments.length > 1 ? "s" : ""}
                                </Text>
                              </HStack>
                            )}
                          </HStack>
                        </VStack>
                      </Box>

                      <Button
                        variant="ghost"
                        rightIcon={<FiArrowRight />}
                        size="sm"
                        h="38px"
                        colorScheme="blue"
                        borderRadius="xl"
                        w="full"
                        justifyContent="space-between"
                        px={4}
                        fontWeight="600"
                        whiteSpace="nowrap"
                        bg="blackAlpha.50"
                        _dark={{ bg: "whiteAlpha.50", _groupHover: { bg: "whiteAlpha.150", color: "blue.300" } }}
                        _groupHover={{ bg: "blue.50", color: "blue.600" }}
                      >
                        Manage Company
                      </Button>
                    </Flex>
                  </Box>
                );
              })}
            </Grid>
          ) : (
            <Flex
              direction="column"
              align="center"
              justify="center"
              bg={surfaceBg}
              border="1px dashed"
              borderColor={borderColor}
              borderRadius="2xl"
              p={10}
              textAlign="center"
              minH="340px"
            >
              <Flex
                w="72px"
                h="72px"
                bg="blue.50"
                color="blue.500"
                _dark={{ bg: "whiteAlpha.100", color: "blue.300" }}
                borderRadius="full"
                align="center"
                justify="center"
                mb={5}
              >
                <Icon as={FiSearch} boxSize={8} />
              </Flex>
              <Text fontWeight="800" fontSize="xl" color={headingText}>
                No companies found
              </Text>
              <Text mt={2} color={mutedText} maxW="md" fontSize="sm">
                No companies match the current search or status filter. Adjust your filter or create a new company.
              </Text>
              <Button
                mt={6}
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
          )}
        </VStack>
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
              bgGradient="linear(to-r, blue.500, purple.600)"
              _hover={{ bgGradient: "linear(to-r, blue.600, purple.700)" }}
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

      {/* Add subtle animation keyframes */}
      <style jsx global>{`
        @keyframes pulse {
          0% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.1);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </Box>
    </PermissionGate>
  );
});

export default DirectoryPage;
