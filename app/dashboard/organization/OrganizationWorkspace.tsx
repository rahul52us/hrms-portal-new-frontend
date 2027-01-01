"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import { PageBanner } from "@/app/component/common/PageBanner/PageBanner";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import {
  MobileCard,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import {
  OrganizationFilters,
  OrganizationListView,
  OrganizationNode,
  OrganizationPageInfo,
} from "@/app/store/organizationStore/organizationStore";
import stores from "@/app/store/stores";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Box,
  Button,
  Center,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import {
  Building2,
  Network,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import OrganizationPersonDrawer from "./components/OrganizationPersonDrawer";
import OrganizationTable from "./components/OrganizationTable";
import OrganizationTree from "./components/OrganizationTree";

type Filters = {
  search: string;
  department: string;
  team: string;
  locationId: string;
};

const emptyFilters: Filters = {
  search: "",
  department: "",
  team: "",
  locationId: "",
};

const OrganizationWorkspace = observer(() => {
  const { auth, companyStore, organizationStore } = stores;
  const m = useMobileAppTokens();
  const isMobileApp = useIsHrAdminMobile();
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>(emptyFilters);
  const [activeTab] = useState(0);
  const [selectedNode, setSelectedNode] = useState<OrganizationNode | null>(null);
  const [selectedDirectReports, setSelectedDirectReports] = useState<OrganizationNode[]>([]);
  const [selectedDirectReportsPageInfo, setSelectedDirectReportsPageInfo] =
    useState<OrganizationPageInfo | null>(null);
  const [isLoadingPerson, setIsLoadingPerson] = useState(false);
  const [isLoadingMoreDirectReports, setIsLoadingMoreDirectReports] = useState(false);
  const personRequestRef = useRef(0);
  const drawer = useDisclosure();
  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const isSuperadmin = role === "superadmin";
  const canViewOrganization = hasPermission(auth.user, PERMISSION_KEYS.VIEW_USERS);
  const canAssignManagers = hasPermission(auth.user, PERMISSION_KEYS.ASSIGN_MANAGERS);

  const panelBg = useColorModeValue("white", "gray.800");
  const filterBg = useColorModeValue("gray.50", "gray.900");
  const inputBg = useColorModeValue("white", "gray.700");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const labelColor = useColorModeValue("gray.700", "gray.300");
  const muted = useColorModeValue("gray.600", "gray.400");

  useEffect(() => {
    if (isSuperadmin) {
      companyStore.getManagedCompanies().catch(() => undefined);
      return;
    }

    companyStore.initializeCompanyContext();
  }, [companyStore, isSuperadmin]);

  const companyId = companyStore.getActiveCompanyId();

  useEffect(() => {
    setFilters(emptyFilters);
    setSelectedNode(null);

    if (companyId && canViewOrganization) {
      organizationStore.fetchOrganization(companyId).catch(() => undefined);
    } else {
      organizationStore.clear();
    }
  }, [canViewOrganization, companyId, organizationStore]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedFilters(filters), 300);
    return () => window.clearTimeout(timer);
  }, [filters]);

  const data = organizationStore.data;
  const hasActiveFilters = Boolean(
    debouncedFilters.search ||
      debouncedFilters.department ||
      debouncedFilters.team ||
      debouncedFilters.locationId
  );
  const hasAnyFilterInput = Boolean(
    filters.search || filters.department || filters.team || filters.locationId
  );
  const activeListView: OrganizationListView | null =
    activeTab === 1 ? "managers" : activeTab === 2 ? "unassigned" : hasActiveFilters ? "search" : null;

  useEffect(() => {
    if (!companyId || !canViewOrganization || !activeListView) {
      return;
    }
    organizationStore
      .fetchList(activeListView, debouncedFilters as OrganizationFilters)
      .catch(() => undefined);
  }, [activeListView, canViewOrganization, companyId, debouncedFilters, organizationStore]);

  const openNode = (node: OrganizationNode) => {
    const requestId = personRequestRef.current + 1;
    personRequestRef.current = requestId;
    setSelectedNode(node);
    setSelectedDirectReports([]);
    setSelectedDirectReportsPageInfo(null);
    setIsLoadingPerson(true);
    drawer.onOpen();
    organizationStore
      .fetchPerson(node._id)
      .then((person) => {
        if (!person || personRequestRef.current !== requestId) {
          return;
        }
        setSelectedNode(person.node);
        setSelectedDirectReports(person.directReports || []);
        setSelectedDirectReportsPageInfo(person.directReportsPageInfo || null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (personRequestRef.current === requestId) {
          setIsLoadingPerson(false);
        }
      });
  };

  const refreshOrganization = async () => {
    if (!companyId) {
      return;
    }

    await organizationStore.fetchOrganization(companyId);
    if (selectedNode) {
      const person = await organizationStore.fetchPerson(selectedNode._id);
      if (person) {
        setSelectedNode(person.node);
        setSelectedDirectReports(person.directReports || []);
        setSelectedDirectReportsPageInfo(person.directReportsPageInfo || null);
      }
    }
  };

  const loadMoreDrawerDirectReports = async () => {
    if (!selectedNode || !selectedDirectReportsPageInfo?.hasNextPage) {
      return;
    }

    setIsLoadingMoreDirectReports(true);
    try {
      const page = await organizationStore.fetchDirectReportsPage(
        selectedNode._id,
        selectedDirectReportsPageInfo.nextCursor,
        selectedDirectReportsPageInfo.limit
      );
      if (!page) {
        return;
      }
      setSelectedDirectReports((current) => {
        const reportById = new Map(current.map((report) => [report._id, report]));
        page.nodes.forEach((report) => reportById.set(report._id, report));
        return Array.from(reportById.values());
      });
      setSelectedDirectReportsPageInfo(page.pageInfo);
    } finally {
      setIsLoadingMoreDirectReports(false);
    }
  };

  return (
    <PermissionGate
      allowed={canViewOrganization}
      title="Organization module is disabled"
      description="This account does not currently have access to employee organization data."
      fallbackHref="/dashboard/profile"
    >
      <Stack spacing={{ base: 3, md: 5 }} maxW="1600px" mx="auto" w="full" minW={0}>
        <PageBanner
          titlePrefix="Organization"
          titleHighlight="Chart"
          subtitle="Explore your company's reporting hierarchy and team structure."
          icon={Network}
          statLabel={`${data.summary.totalPeople} ${data.summary.totalPeople === 1 ? "Employee" : "Employees"}`}
          statIcon={Users}
          showBackButton={false}
          colorScheme="blue"
        />

        {isMobileApp && (
          <HrMobileKpiStrip
            items={[
              { label: "People", value: data.summary.totalPeople || 0 },
              { label: "Depts", value: data.filters.departments.length || 0, color: "purple.500" },
              { label: "Teams", value: data.filters.teams.length || 0, color: "teal.500" },
              { label: "Sites", value: data.filters.locations.length || 0, color: "orange.500" },
            ]}
          />
        )}

        {/* FILTER BAR */}
        {isMobileApp ? (
          <Stack spacing={2.5}>
            <MobileSearchBar
              value={filters.search}
              onChange={(val) =>
                setFilters((current) => ({ ...current, search: val }))
              }
              placeholder="Search employee name..."
            />
            <MobileCard p={3.5}>
              <SimpleGrid columns={2} spacing={2.5}>
                <AppSelect
                  size="sm"
                  aria-label="Filter by department"
                  value={filters.department}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, department: event.target.value }))
                  }
                >
                  <option value="">All depts</option>
                  {data.filters.departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </AppSelect>
                <AppSelect
                  size="sm"
                  aria-label="Filter by team"
                  value={filters.team}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, team: event.target.value }))
                  }
                >
                  <option value="">All teams</option>
                  {data.filters.teams.map((team) => (
                    <option key={team} value={team}>
                      {team}
                    </option>
                  ))}
                </AppSelect>
                <AppSelect
                  size="sm"
                  aria-label="Filter by location"
                  value={filters.locationId}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, locationId: event.target.value }))
                  }
                >
                  <option value="">All sites</option>
                  {data.filters.locations.map((location) => (
                    <option key={location._id} value={location._id}>
                      {location.name}
                    </option>
                  ))}
                </AppSelect>
                <Button
                  h="44px"
                  borderRadius="14px"
                  variant={hasAnyFilterInput ? "solid" : "outline"}
                  bg={hasAnyFilterInput ? m.accent : undefined}
                  color={hasAnyFilterInput ? "white" : m.heading}
                  borderColor={m.border}
                  fontSize="13px"
                  fontWeight="700"
                  leftIcon={<Icon as={RotateCcw} boxSize={3.5} />}
                  isDisabled={!hasAnyFilterInput}
                  onClick={() => setFilters(emptyFilters)}
                >
                  Clear
                </Button>
              </SimpleGrid>
            </MobileCard>
          </Stack>
        ) : (
        <Box
          bg={panelBg}
          borderWidth="1px"
          borderColor={borderColor}
          borderRadius={{ base: "22px", md: "2xl" }}
          p={{ base: 3.5, md: 5 }}
          boxShadow="sm"
        >
          <SimpleGrid columns={{ base: 2, sm: 2, lg: 5 }} spacing={{ base: 2.5, md: 3.5 }} alignItems="end">
            <FormControl minW={0}>
              <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                Search by Name
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" h="40px">
                  <Icon as={Search} boxSize={4} color={muted} />
                </InputLeftElement>
                <Input
                  bg={inputBg}
                  borderColor={borderColor}
                  _hover={{ borderColor: "gray.300" }}
                  _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px var(--chakra-colors-blue-500)" }}
                  value={filters.search}
                  placeholder="Type a name..."
                  h="40px"
                  fontSize="sm"
                  borderRadius="xl"
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      search: event.target.value,
                    }))
                  }
                />
              </InputGroup>
            </FormControl>

            <FormControl minW={0}>
              <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                Department
              </FormLabel>
              <AppSelect
                size="md"
                h="40px"
                bg={inputBg}
                borderColor={borderColor}
                value={filters.department}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    department: event.target.value,
                  }))
                }
              >
                <option value="">All departments</option>
                {data.filters.departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </AppSelect>
            </FormControl>

            <FormControl minW={0}>
              <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                Team
              </FormLabel>
              <AppSelect
                size="md"
                h="40px"
                bg={inputBg}
                borderColor={borderColor}
                value={filters.team}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    team: event.target.value,
                  }))
                }
              >
                <option value="">All teams</option>
                {data.filters.teams.map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </AppSelect>
            </FormControl>

            <FormControl minW={0}>
              <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                Location
              </FormLabel>
              <AppSelect
                size="md"
                h="40px"
                bg={inputBg}
                borderColor={borderColor}
                value={filters.locationId}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    locationId: event.target.value,
                  }))
                }
              >
                <option value="">All locations</option>
                {data.filters.locations.map((location) => (
                  <option key={location._id} value={location._id}>
                    {location.name}
                  </option>
                ))}
              </AppSelect>
            </FormControl>

            <Button
              w="full"
              h="40px"
              colorScheme="blue"
              variant={hasAnyFilterInput ? "solid" : "outline"}
              leftIcon={<Icon as={RotateCcw} boxSize={4} />}
              isDisabled={!hasAnyFilterInput}
              onClick={() => setFilters(emptyFilters)}
              borderRadius="xl"
              fontSize="sm"
            >
              Clear Filters
            </Button>
          </SimpleGrid>
        </Box>
        )}

        {organizationStore.error ? (
          <Alert status="error" borderRadius="xl">
            <AlertIcon />
            <Box flex="1">
              <AlertTitle>Organization data could not be loaded</AlertTitle>
              <AlertDescription>{organizationStore.error}</AlertDescription>
            </Box>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refreshOrganization().catch(() => undefined)}
            >
              Retry
            </Button>
          </Alert>
        ) : null}

        {!companyId ? (
          <Box
            bg={panelBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
            py={16}
            px={4}
            textAlign="center"
            boxShadow="sm"
          >
            <Icon as={Building2} boxSize={8} color={muted} />
            <Text mt={3} fontWeight="800">
              Select a company
            </Text>
            <Text mt={1} fontSize="sm" color={muted}>
              Choose a company from the header to view its organization.
            </Text>
          </Box>
        ) : organizationStore.isLoading && data.nodes.length === 0 ? (
          <Center
            minH="320px"
            bg={panelBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
            boxShadow="sm"
          >
            <Stack align="center" spacing={3}>
              <Spinner color="blue.500" />
              <Text color={muted}>Loading organization structure...</Text>
            </Stack>
          </Center>
        ) : (
          <Box
            bg={panelBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
            p={{ base: 3, md: 6 }}
            boxShadow="sm"
            minW={0}
            overflow="hidden"
          >
            {hasActiveFilters ? (
              <Box bg={filterBg} borderRadius="xl" p={{ base: 2, md: 4 }} borderWidth="1px" borderColor={borderColor}>
                <OrganizationTable
                  nodes={organizationStore.listPages.search.nodes}
                  pageInfo={organizationStore.listPages.search.pageInfo}
                  isLoading={organizationStore.listLoading.search}
                  emptyTitle="No matching employees"
                  emptyDescription="No employees match the current organization filters."
                  onSelect={openNode}
                  onLoadMore={() =>
                    organizationStore
                      .fetchList("search", debouncedFilters, true)
                      .catch(() => undefined)
                  }
                />
              </Box>
            ) : (
              <OrganizationTree
                key={companyId}
                nodes={data.nodes}
                roots={data.roots}
                rootPageInfo={data.rootPageInfo}
                childrenPageInfo={organizationStore.childrenPageInfo}
                loadingChildrenIds={organizationStore.loadingChildrenIds}
                isLoadingRoots={organizationStore.isLoadingRoots}
                onLoadChildren={organizationStore.fetchChildren}
                onLoadMoreRoots={organizationStore.loadMoreRoots}
                onSelect={openNode}
              />
            )}
          </Box>
        )}
      </Stack>

      <OrganizationPersonDrawer
        node={selectedNode}
        directReports={selectedDirectReports}
        directReportsPageInfo={selectedDirectReportsPageInfo}
        isLoadingDetails={isLoadingPerson}
        isLoadingMoreDirectReports={isLoadingMoreDirectReports}
        companyId={companyId || ""}
        isOpen={drawer.isOpen}
        canAssignManagers={canAssignManagers}
        onClose={() => {
          drawer.onClose();
          personRequestRef.current += 1;
          setSelectedNode(null);
          setSelectedDirectReports([]);
          setSelectedDirectReportsPageInfo(null);
        }}
        onHierarchyUpdated={refreshOrganization}
        onLoadMoreDirectReports={() =>
          loadMoreDrawerDirectReports().catch(() => undefined)
        }
      />
    </PermissionGate>
  );
});

export default OrganizationWorkspace;
