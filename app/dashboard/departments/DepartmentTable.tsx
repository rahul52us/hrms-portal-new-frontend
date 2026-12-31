import axios from "axios";
import {
  DepartmentArchiveImpact,
  departmentStore,
} from "@/app/store/departmentStore/departmentStore";
import stores from "@/app/store/stores";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import ConfirmationModal from "@/app/component/common/ConfirmationModal/ConfirmationModal";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import MobileDepartmentsScreen from "@/app/component/hradmin/mobile/MobileDepartmentsScreen";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { AddIcon, ChevronRightIcon } from "@chakra-ui/icons";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Heading,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
  Spinner,
  Stack,
  Switch,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tooltip,
  Tr,
  useColorModeValue,
  useDisclosure,
  VStack
} from "@chakra-ui/react";
import { ChevronLeftIcon } from "lucide-react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import {
  FiAlertCircle,
  FiMoreVertical,
  FiArchive,
  FiArrowRight,
  FiBriefcase,
  FiEdit2,
  FiFileText,
  FiHash,
  FiLayers,
  FiList,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import AddDepartmentModal from "./AddDepartment";
import DepartmentClosureDrawer from "./DepartmentClosureDrawer";

type DepartmentTableProps = {
  companyId?: string;
  companyName?: string;
};

const DepartmentTable = ({ companyId, companyName }: DepartmentTableProps) => {
  const role = String(
    stores.auth.role || stores.auth.user?.role || ""
  ).trim().toLowerCase().replace(/^hr[-\s]?admin$/, "hradmin").replace(/^head[-\s]?hr$/, "hradmin");

  const canManageDepartments = ["superadmin", "admin", "hradmin"].includes(role);
  const isHrMobile = useIsHrAdminMobile();

  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isArchiveOpen,
    onOpen: onArchiveOpen,
    onClose: onArchiveClose,
  } = useDisclosure();
  const {
    isOpen: isHeadOpen,
    onOpen: onHeadOpen,
    onClose: onHeadClose,
  } = useDisclosure();
  const {
    isOpen: isEmployeesOpen,
    onOpen: onEmployeesOpen,
    onClose: onEmployeesClose,
  } = useDisclosure();
  const {
    isOpen: isTeamsOpen,
    onOpen: onTeamsOpen,
    onClose: onTeamsClose,
  } = useDisclosure();
  const {
    isOpen: isTransferOpen,
    onOpen: onTransferOpen,
    onClose: onTransferClose,
  } = useDisclosure();

  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [archiveImpact, setArchiveImpact] =
    useState<DepartmentArchiveImpact | null>(null);
  const [archiveReason, setArchiveReason] = useState("");
  const [archiveImpactError, setArchiveImpactError] = useState("");
  const [isArchiveImpactLoading, setIsArchiveImpactLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [teamError, setTeamError] = useState("");
  const [headError, setHeadError] = useState("");
  const [deleteTeamId, setDeleteTeamId] = useState("");
  const [headDept, setHeadDept] = useState<any>(null);
  const [departmentHeadId, setDepartmentHeadId] = useState("");
  const [headCandidates, setHeadCandidates] = useState<any[]>([]);
  const [isHeadCandidatesLoading, setIsHeadCandidatesLoading] = useState(false);
  const [employeesDept, setEmployeesDept] = useState<any>(null);
  const [departmentEmployees, setDepartmentEmployees] = useState<any[]>([]);
  const [departmentEmployeesPage, setDepartmentEmployeesPage] = useState(1);
  const [departmentEmployeesPagination, setDepartmentEmployeesPagination] = useState<any>({
    total: 0,
    totalPages: 1,
    page: 1,
  });
  const [isDepartmentEmployeesLoading, setIsDepartmentEmployeesLoading] = useState(false);
  const [teamsDept, setTeamsDept] = useState<any>(null);
  const [teamForm, setTeamForm] = useState({
    id: "",
    name: "",
    code: "",
    description: "",
    isActive: true,
  });

  const limit = 20;
  const employeesLimit = 20;

  const cardBg = useColorModeValue("white", "gray.800");
  const softBg = useColorModeValue("gray.50", "gray.700");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const subtleBorderColor = useColorModeValue("gray.100", "gray.700");

  const headingColor = useColorModeValue("gray.900", "white");
  const textColor = useColorModeValue("gray.800", "white");
  const mutedTextColor = useColorModeValue("gray.500", "gray.400");

  const headerBg = useColorModeValue("gray.800", "gray.900");
  const rowHoverBg = useColorModeValue("blue.50", "blue.900");
  const tableRowEvenBg = useColorModeValue("white", "gray.800");
  const tableRowOddBg = useColorModeValue("gray.50", "gray.700");

  const statTextColor = useColorModeValue("gray.500", "gray.400");
  const statNumberColor = useColorModeValue("blue.600", "blue.400");
  const statNumberPurple = useColorModeValue("purple.600", "purple.400");
  const statNumberOrange = useColorModeValue("orange.600", "orange.400");

  const emptyStateBg = useColorModeValue("gray.50", "gray.700");
  const emptyStateBorder = useColorModeValue("gray.200", "gray.600");
  const emptyStateText = useColorModeValue("gray.700", "gray.200");
  const emptyStateSubtext = useColorModeValue("gray.500", "gray.400");

  const errorBg = useColorModeValue("red.50", "red.900");
  const errorBorder = useColorModeValue("red.200", "red.700");
  const errorText = useColorModeValue("red.600", "red.300");

  const modalBg = useColorModeValue("white", "gray.800");
  const modalCloseBtnColor = useColorModeValue("gray.500", "gray.400");
  const modalSuccessBg = useColorModeValue("green.50", "green.900");
  const modalSuccessBorder = useColorModeValue("green.200", "green.700");
  const modalTextColor = useColorModeValue("gray.500", "gray.400");

  useEffect(() => { const timer = window.setTimeout(() => { setSearchTerm(search.trim()); setPage(1); }, 300); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => {
    if (companyId) {
      departmentStore
        .fetchDepartments(companyId, page, limit, searchTerm)
        .catch(() => undefined);
    }
  }, [companyId, page, searchTerm]);

  const normalizeRole = (value: unknown) =>
    String(value || "")
      .trim()
      .toLowerCase()
      .replace(/^department[-\s]?head$/i, "departmenthead")
      .replace(/^l\s*(\d+)\s*manager$/i, "l$1-manager")
      .replace(/\s+/g, "-");

  const formatRoleLabel = (value: unknown) => {
    const normalized = normalizeRole(value);
    if (!normalized || normalized === "user") return "Employee";
    if (normalized === "departmenthead") return "Department Head";

    return normalized
      .split("-")
      .map((part) =>
        part.startsWith("l") && /\d+/.test(part.slice(1))
          ? part.toUpperCase()
          : `${part.charAt(0).toUpperCase()}${part.slice(1)}`
      )
      .join(" ");
  };

  const getHeadName = (dept: any) => dept?.departmentHead?.name || "No head assigned";
  const getHeadEmail = (dept: any) => dept?.departmentHead?.username || "";

  const totalPages = Math.max(
    1,
    Math.ceil((departmentStore.pagination?.total || 0) / limit)
  );

  const stats = {
    total: departmentStore.pagination?.total || 0,
    currentPage: departmentStore.departments.length,
    totalPages,
  };

  const handleEdit = (dept: any) => {
    setSelectedDept(dept);
    onOpen();
  };

  const handleCreate = () => {
    setSelectedDept(null);
    onOpen();
  };

  const handleArchiveClick = async (id: string) => {
    setArchiveId(id);
    setArchiveImpact(null);
    setArchiveImpactError("");
    setArchiveReason("");
    setIsArchiveImpactLoading(true);
    onArchiveOpen();

    try {
      const impact = await departmentStore.getDepartmentArchiveImpact(id);
      setArchiveImpact(impact);
    } catch (err: any) {
      setArchiveImpactError(
        err?.response?.data?.message || "Failed to check department dependencies"
      );
    } finally {
      setIsArchiveImpactLoading(false);
    }
  };

  const handleArchiveClose = () => {
    if (departmentStore.isSubmitting) return;

    setArchiveId(null);
    setArchiveImpact(null);
    setArchiveImpactError("");
    setArchiveReason("");
    onArchiveClose();
  };

  const openDepartmentTransfer = () => {
    onArchiveClose();
    onTransferOpen();
  };

  const closeDepartmentTransfer = async () => {
    if (departmentStore.isSubmitting) return;

    onTransferClose();
    if (!archiveId) return;

    onArchiveOpen();
    setIsArchiveImpactLoading(true);
    setArchiveImpactError("");
    try {
      const impact = await departmentStore.getDepartmentArchiveImpact(archiveId);
      setArchiveImpact(impact);
    } catch (err: any) {
      setArchiveImpactError(
        err?.response?.data?.message || "Failed to check department dependencies"
      );
    } finally {
      setIsArchiveImpactLoading(false);
    }
  };

  const handleEmployeesTransferred = async (
    impact: DepartmentArchiveImpact
  ) => {
    setArchiveImpact(impact);
    setArchiveImpactError("");
    onTransferClose();
    onArchiveOpen();

    if (companyId) {
      await departmentStore.fetchDepartments(companyId, page, limit, searchTerm);
    }
  };

  const fetchHeadCandidates = async () => {
    if (!companyId) return;

    setIsHeadCandidatesLoading(true);
    try {
      const { data } = await axios.get("/admin/users", {
        params: {
          companyId,
          page: 1,
          limit: 100,
        },
      });
      const users = data?.data?.users || [];
      setHeadCandidates(
        users.filter(
          (user: any) => !["admin", "superadmin", "hradmin"].includes(normalizeRole(user.role))
        )
      );
    } catch (err: any) {
      setHeadCandidates([]);
      setHeadError(getApiErrorMessage(err?.response?.data || err, "Could not load department head candidates"));
    } finally {
      setIsHeadCandidatesLoading(false);
    }
  };

  const handleAssignHeadClick = (dept: any) => {
    setHeadError(""); departmentStore.clearError();
    setHeadDept(dept);
    setDepartmentHeadId(String(dept?.departmentHead?._id || ""));
    setHeadCandidates([]);
    onHeadOpen();
    fetchHeadCandidates().catch(() => undefined);
  };

  const confirmAssignHead = async () => {
    if (!headDept?._id || !companyId) return;
    setHeadError("");
    try {
    await departmentStore.assignDepartmentHead(headDept._id, {
      departmentHeadId,
    });
    await departmentStore.fetchDepartments(companyId, page, limit, searchTerm);
    setHeadDept(null);
    setDepartmentHeadId("");
    onHeadClose();
    } catch (err: any) { setHeadError(getApiErrorMessage(err?.response?.data || err, "Could not assign department head")); departmentStore.clearError(); }
  };

  const fetchDepartmentEmployees = async (dept: any, nextPage = 1) => {
    if (!companyId || !dept?.departmentName) return;

    setIsDepartmentEmployeesLoading(true);
    try {
      const { data } = await axios.get("/admin/users", {
        params: {
          companyId,
          department: dept.departmentName,
          page: nextPage,
          limit: employeesLimit,
        },
      });
      setDepartmentEmployees(data?.data?.users || []);
      setDepartmentEmployeesPagination({
        total: data?.data?.total || 0,
        totalPages: data?.data?.totalPages || 1,
        page: data?.data?.page || nextPage,
      });
      setDepartmentEmployeesPage(nextPage);
    } catch {
      setDepartmentEmployees([]);
      setDepartmentEmployeesPagination({ total: 0, totalPages: 1, page: nextPage });
    } finally {
      setIsDepartmentEmployeesLoading(false);
    }
  };

  const handleViewEmployees = (dept: any) => {
    setEmployeesDept(dept);
    setDepartmentEmployees([]);
    setDepartmentEmployeesPage(1);
    onEmployeesOpen();
    fetchDepartmentEmployees(dept, 1).catch(() => undefined);
  };

  const resetTeamForm = () =>
    setTeamForm({
      id: "",
      name: "",
      code: "",
      description: "",
      isActive: true,
    });

  const getDepartmentTeams = (dept: any) =>
    Array.isArray(dept?.teams) ? dept.teams : [];

  const handleManageTeams = (dept: any) => {
    setTeamError(""); setDeleteTeamId(""); departmentStore.clearError();
    setTeamsDept(dept);
    resetTeamForm();
    onTeamsOpen();
  };

  const handleEditTeam = (team: any) => {
    setTeamError("");
    setTeamForm({
      id: String(team?._id || ""),
      name: team?.name || "",
      code: team?.code || "",
      description: team?.description || "",
      isActive: team?.isActive !== false,
    });
  };

  const handleSaveTeam = async () => {
    if (!teamsDept?._id || !teamForm.name.trim()) return;

    setTeamError("");
    try {
      const payload = {
        name: teamForm.name.trim(),
        code: teamForm.code.trim(),
        description: teamForm.description.trim(),
        isActive: teamForm.isActive,
      };
      const response = teamForm.id
        ? await departmentStore.updateDepartmentTeam(teamsDept._id, teamForm.id, payload)
        : await departmentStore.addDepartmentTeam(teamsDept._id, payload);

      setTeamsDept(response?.data || teamsDept);
      resetTeamForm();
    } catch (err: any) { setTeamError(getApiErrorMessage(err?.response?.data || err, "Could not save team")); departmentStore.clearError(); }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!teamsDept?._id || !teamId) return;

    setTeamError("");
    try {
      const response = await departmentStore.deleteDepartmentTeam(teamsDept._id, teamId);
      setTeamsDept(response?.data || teamsDept);
      resetTeamForm();
    } catch (err: any) { setTeamError(getApiErrorMessage(err?.response?.data || err, "Could not delete team")); departmentStore.clearError(); }
    finally { setDeleteTeamId(""); }
  };

  const handleSaved = async (mode: "create" | "update") => {
    if (!companyId) return;

    if (mode === "create" && page !== 1) {
      setPage(1);
      return;
    }

    await departmentStore.fetchDepartments(companyId, page, limit, searchTerm);
  };

  const confirmArchive = async () => {
    if (
      !archiveId ||
      !companyId ||
      !archiveImpact?.canArchive ||
      archiveReason.trim().length < 3
    ) {
      return;
    }

    const moveToPreviousPage =
      page > 1 && departmentStore.departments.length === 1;

    try {
      await departmentStore.archiveDepartment(archiveId, archiveReason.trim());
      setArchiveId(null);
      setArchiveImpact(null);
      setArchiveImpactError("");
      setArchiveReason("");
      onArchiveClose();

      if (moveToPreviousPage) {
        setPage((currentPage) => currentPage - 1);
        return;
      }

      await departmentStore.fetchDepartments(companyId, page, limit, searchTerm);
    } catch (err: any) {
      const latestImpact = err?.response?.data?.data;
      if (latestImpact?.counts && Array.isArray(latestImpact?.blockers)) {
        setArchiveImpact(latestImpact);
      }
      setArchiveImpactError(
        err?.response?.data?.message || "Failed to archive department"
      );
    }
  };

  const DepartmentAvatar = ({
    name,
    index,
    size = "md",
  }: {
    name?: string;
    index: number;
    size?: "sm" | "md";
  }) => {
    const colors = ["blue", "purple", "green", "orange", "pink"];
    const color = colors[index % colors.length];

    return (
      <Box
        w={size === "sm" ? 8 : 9}
        h={size === "sm" ? 8 : 9}
        rounded="xl"
        bgGradient={`linear(to-br, ${color}.400, ${color}.600)`}
        display="flex"
        alignItems="center"
        justifyContent="center"
        color="white"
        fontWeight="800"
        flexShrink={0}
      >
        {name?.charAt(0).toUpperCase() || "D"}
      </Box>
    );
  };

  const DepartmentActions = ({ dept }: { dept: any }) => {
    if (!canManageDepartments) return null;

    return (
      <HStack spacing={1} justify="flex-end">
        <Tooltip label="Manage teams" hasArrow>
          <IconButton
            aria-label="Manage teams"
            icon={<Icon as={FiLayers} />}
            size="sm"
            variant="ghost"
            colorScheme="purple"
            onClick={() => handleManageTeams(dept)}
          />
        </Tooltip>

        <Tooltip label="Edit department" hasArrow>
          <IconButton
            aria-label="Edit department"
            icon={<Icon as={FiEdit2} />}
            size="sm"
            variant="ghost"
            colorScheme="blue"
            onClick={() => handleEdit(dept)}
          />
        </Tooltip>

        <Tooltip label="Assign department head" hasArrow>
          <IconButton
            aria-label="Assign department head"
            icon={<Icon as={FiUserCheck} />}
            size="sm"
            variant="ghost"
            colorScheme="green"
            onClick={() => handleAssignHeadClick(dept)}
          />
        </Tooltip>

        <Tooltip label="Archive department" hasArrow>
          <IconButton
            aria-label="Archive department"
            icon={<Icon as={FiArchive} />}
            size="sm"
            variant="ghost"
            colorScheme="orange"
            onClick={() => handleArchiveClick(dept._id)}
          />
        </Tooltip>
      </HStack>
    );
  };

  const StatsCards = () => {
    if (!companyId || departmentStore.departments.length === 0) return null;

    if (isHrMobile) {
      return (
        <HrMobileKpiStrip
          mb={3}
          items={[
            { label: "Departments", value: stats.total },
            { label: "Showing", value: stats.currentPage, color: "purple.500" },
            { label: "Page", value: `${page}/${stats.totalPages}`, color: "orange.500" },
          ]}
        />
      );
    }

    return (
      <SimpleGrid
        columns={3}
        spacing={{ base: 2, md: 3.5 }}
        mb={{ base: 3, md: 3.5 }}
      >
        <V2StatCard
          label="Departments"
          value={stats.total}
          detail="Across organization"
          icon={FiBriefcase}
          accent="blue"
        />
        <V2StatCard
          label="Showing"
          value={stats.currentPage}
          detail="Current view count"
          icon={FiLayers}
          accent="purple"
        />
        <V2StatCard
          label="Page"
          value={`${page} / ${stats.totalPages}`}
          detail="Active directory page"
          icon={FiFileText}
          accent="orange"
        />
      </SimpleGrid>
    );
  };

  const DesktopTable = () => (
    <Box display={{ base: "none", lg: viewMode === "table" ? "block" : "none" }}>
      <TableContainer overflowX="auto">
        <Table variant="simple" size="sm">
          <Thead bg={t.tableHeadBg}>
            <Tr>
              <Th>Department Name</Th>
              <Th>Code</Th>
              <Th>Teams</Th>
              <Th>Department Head</Th>
              <Th>Employees</Th>
              {canManageDepartments ? <Th textAlign="right">Actions</Th> : null}
            </Tr>
          </Thead>

          <Tbody>
            {departmentStore.departments.map((dept, index) => (
              <Tr
                key={dept._id}
                _hover={{ bg: t.hoverSurfaceBg }}
                transition="background 0.2s"
              >
                <Td>
                  <HStack spacing={3}>
                    <DepartmentAvatar name={dept.departmentName} index={index} size="sm" />
                    <Text fontWeight="700" fontSize="sm" color={t.headingColor}>
                      {dept.departmentName}
                    </Text>
                  </HStack>
                </Td>

                <Td>
                  <Badge
                    variant="subtle"
                    colorScheme="purple"
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="700"
                  >
                    <HStack spacing={1}>
                      <Icon as={FiHash} boxSize={3} />
                      <Text>{dept.code}</Text>
                    </HStack>
                  </Badge>
                </Td>

                <Td>
                  <Button
                    size="xs"
                    variant="outline"
                    borderRadius="full"
                    colorScheme="purple"
                    leftIcon={<Icon as={FiLayers} />}
                    onClick={() => handleManageTeams(dept)}
                  >
                    {dept.teamCount ?? getDepartmentTeams(dept).length}
                  </Button>
                </Td>

                <Td>
                  <VStack align="start" spacing={0.5}>
                    <Text fontWeight="600" fontSize="sm" color={t.headingColor}>
                      {getHeadName(dept)}
                    </Text>
                    <Text fontSize="xs" color={t.mutedColor}>
                      {getHeadEmail(dept) || "Assign a head"}
                    </Text>
                  </VStack>
                </Td>

                <Td>
                  <HStack spacing={2} flexWrap="wrap">
                    <Button
                      size="xs"
                      variant="outline"
                      borderRadius="full"
                      colorScheme="blue"
                      leftIcon={<Icon as={FiUsers} />}
                      onClick={() => handleViewEmployees(dept)}
                    >
                      {dept.employeeCount || 0}
                    </Button>
                    <Text fontSize="xs" color={t.mutedColor}>
                      {dept.activeEmployeeCount || 0} active · {dept.managerCount || 0} {(dept.managerCount || 0) === 1 ? "mgr" : "mgrs"}
                    </Text>
                  </HStack>
                </Td>

                {canManageDepartments ? (
                  <Td textAlign="right">
                    <DepartmentActions dept={dept} />
                  </Td>
                ) : null}
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>
    </Box>
  );

  const MobileCards = () => (
    <Stack display={{ base: "flex", lg: viewMode === "compact" ? "flex" : "none" }} spacing={2.5} p={{ base: 3, md: 4 }}>
      {departmentStore.departments.map((dept, index) => (
        <Box
          key={dept._id}
          bg={t.subtleSurfaceBg}
          borderWidth="1px"
          borderColor={t.borderColor}
          borderLeftWidth="4px"
          borderLeftColor={t.accentHex}
          borderRadius="14px"
          p={3}
        >
          <Flex align={{ base: "start", sm: "center" }} justify="space-between" direction={{ base: "column", sm: "row" }} gap={3}>
            <Flex align="flex-start" gap={3} minW={0} flex="1">
              <DepartmentAvatar name={dept.departmentName} index={index} size="sm" />

              <Box minW={0} flex="1">
                <HStack spacing={2} flexWrap="wrap">
                  <Text
                    fontSize="sm"
                    fontWeight="700"
                    color={t.headingColor}
                    lineHeight="1.25"
                    noOfLines={2}
                  >
                    {dept.departmentName}
                  </Text>
                  <Badge
                    variant="subtle"
                    colorScheme="purple"
                    rounded="full"
                    px={2}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="700"
                  >
                    <HStack spacing={1}>
                      <Icon as={FiHash} boxSize={2.5} />
                      <Text>{dept.code}</Text>
                    </HStack>
                  </Badge>
                </HStack>

                <Text mt={1} fontSize="xs" color={t.mutedColor} noOfLines={2}>
                  Head: {getHeadName(dept)} · {dept.activeEmployeeCount || 0}/{dept.employeeCount || 0} active · {dept.managerCount || 0} managers
                </Text>
                <HStack mt={2} spacing={2} flexWrap="wrap">
                  <Button
                    size="xs"
                    h="30px"
                    variant="outline"
                    borderRadius="full"
                    colorScheme="purple"
                    leftIcon={<Icon as={FiLayers} />}
                    onClick={() => handleManageTeams(dept)}
                  >
                    {dept.teamCount ?? getDepartmentTeams(dept).length} teams
                  </Button>
                  <Button
                    size="xs"
                    h="30px"
                    variant="outline"
                    borderRadius="full"
                    colorScheme="blue"
                    leftIcon={<Icon as={FiUsers} />}
                    onClick={() => handleViewEmployees(dept)}
                  >
                    {dept.employeeCount || 0} employees
                  </Button>
                </HStack>
              </Box>
            </Flex>

            {canManageDepartments ? (
              <Menu placement="bottom-end" isLazy>
                <MenuButton
                  as={IconButton}
                  aria-label="Department actions"
                  icon={<FiMoreVertical />}
                  size="sm"
                  h="34px"
                  w="34px"
                  minW="34px"
                  borderRadius="full"
                  variant="outline"
                  borderColor={t.borderColor}
                  alignSelf="flex-start"
                  flexShrink={0}
                />
                <MenuList minW="190px" borderRadius="14px" p={1.5} boxShadow="lg" borderColor={t.borderColor} bg={t.surfaceBg}>
                  <MenuItem borderRadius="10px" fontSize="sm" icon={<Icon as={FiLayers} />} onClick={() => handleManageTeams(dept)}>
                    Manage teams
                  </MenuItem>
                  <MenuItem borderRadius="10px" fontSize="sm" icon={<Icon as={FiEdit2} />} onClick={() => handleEdit(dept)}>
                    Edit department
                  </MenuItem>
                  <MenuItem borderRadius="10px" fontSize="sm" icon={<Icon as={FiUserCheck} />} onClick={() => handleAssignHeadClick(dept)}>
                    Assign department head
                  </MenuItem>
                  <MenuDivider />
                  <MenuItem borderRadius="10px" fontSize="sm" color="orange.500" icon={<Icon as={FiArchive} />} onClick={() => handleArchiveClick(dept._id)}>
                    Archive department
                  </MenuItem>
                </MenuList>
              </Menu>
            ) : null}
          </Flex>
        </Box>
      ))}
    </Stack>
  );

  const Pagination = () => (
    <Flex
      align={{ base: "stretch", sm: "center" }}
      justify="space-between"
      px={{ base: 3.5, md: 4 }}
      py={3}
      borderTopWidth="1px"
      borderColor={t.borderColor}
      gap={3}
      direction={{ base: "column", sm: "row" }}
    >
      <Text
        fontSize="xs"
        fontWeight="600"
        color={t.mutedColor}
        textAlign={{ base: "center", sm: "left" }}
      >
        Page {page} of {totalPages} · {departmentStore.pagination?.total || 0} total
      </Text>

      <HStack spacing={1.5} justify={{ base: "center", sm: "flex-end" }}>
        <Button
          size="xs"
          borderRadius="full"
          borderColor={t.borderColor}
          onClick={() => setPage((p) => p - 1)}
          isDisabled={page === 1}
          leftIcon={<ChevronLeftIcon size={14} />}
          variant="outline"
        >
          Prev
        </Button>

        <HStack spacing={1} display={{ base: "none", sm: "flex" }}>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNum;

            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (page <= 3) {
              pageNum = i + 1;
            } else if (page >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = page - 2 + i;
            }

            return (
              <Button
                key={pageNum}
                size="xs"
                borderRadius="full"
                variant={page === pageNum ? "solid" : "outline"}
                bg={page === pageNum ? t.accentHex : undefined}
                color={page === pageNum ? "white" : undefined}
                borderColor={t.borderColor}
                onClick={() => setPage(pageNum)}
                minW="28px"
              >
                {pageNum}
              </Button>
            );
          })}
        </HStack>

        <Button
          size="xs"
          borderRadius="full"
          borderColor={t.borderColor}
          onClick={() => setPage((p) => p + 1)}
          isDisabled={page >= totalPages}
          rightIcon={<ChevronRightIcon />}
          variant="outline"
        >
          Next
        </Button>
      </HStack>
    </Flex>
  );

  return (
    <Box>
      {isHrMobile ? (
        <MobileDepartmentsScreen
          departments={departmentStore.departments}
          loading={Boolean(departmentStore.isLoading)}
          stats={stats}
          page={page}
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          canManage={canManageDepartments}
          getHeadName={getHeadName}
          getTeamCount={(dept) => dept.teamCount ?? getDepartmentTeams(dept).length}
          onRefresh={() => {
            if (companyId) departmentStore.fetchDepartments(companyId, page, limit, searchTerm).catch(() => undefined);
          }}
          onAdd={handleCreate}
          onEdit={handleEdit}
          onManageHead={handleAssignHeadClick}
          onManageTeams={handleManageTeams}
          onViewEmployees={handleViewEmployees}
          onDelete={(dept) => handleArchiveClick(dept._id)}
        />
      ) : (
      <>
      <StatsCards />

      <Box
        bg={t.surfaceBg}
        borderWidth="1px"
        borderColor={t.borderColor}
        borderRadius="18px"
        boxShadow={t.cardShadow}
        overflow="hidden"
      >
        <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor}>
          <Flex
            direction={{ base: "column", lg: "row" }}
            align={{ base: "stretch", lg: "center" }}
            justify="space-between"
            gap={3}
          >
            <HStack spacing={3} flexWrap="wrap" flex={1}>
              <Box minW={0}>
                <Heading size="sm" fontWeight="800" color={t.headingColor}>
                  Organization Directory
                </Heading>
                <Text fontSize="xs" color={t.mutedColor} noOfLines={1}>
                  {companyName
                    ? `${canManageDepartments ? "Manage" : "View"} departments for ${companyName}`
                    : `Select a company to ${canManageDepartments ? "view and manage" : "view"} departments`}
                </Text>
              </Box>
              <InputGroup size="sm" maxW={{ base: "100%", md: "320px" }}>
                <InputLeftElement pointerEvents="none" color={t.mutedColor}>
                  <FiSearch />
                </InputLeftElement>
                <Input
                  aria-label="Search departments"
                  borderRadius="full"
                  bg={t.subtleSurfaceBg}
                  borderColor={t.borderColor}
                  placeholder="Department name or code"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </InputGroup>
            </HStack>

            <HStack spacing={2} flexWrap="wrap" justify={{ base: "stretch", lg: "flex-end" }}>
              <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
                <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
                <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
              </HStack>

              <Tooltip
                label={
                  !companyId
                    ? "Please select a company first"
                    : !canManageDepartments
                      ? "Only company Admins and HR Admins can manage departments"
                      : "Add new department"
                }
                hasArrow
              >
                <Button
                  leftIcon={<Icon as={FiPlus} />}
                  size="sm"
                  width={{ base: "100%", md: "auto" }}
                  onClick={handleCreate}
                  isDisabled={!companyId || !canManageDepartments}
                  borderRadius="full"
                  px={5}
                  bg={t.accentHex}
                  color="white"
                  _hover={{ opacity: 0.92 }}
                >
                  Add Department
                </Button>
              </Tooltip>
            </HStack>
          </Flex>
        </Box>

        <Box>
          {departmentStore.scopeNotice ? <Box p={{ base: 3, md: 4 }} pb={0}><Alert status="info" borderRadius="12px"><AlertIcon />{departmentStore.scopeNotice}</Alert></Box> : null}
          {departmentStore.isLoading ? (
            <Flex justify="center" py={{ base: 10, md: 14 }}>
              <Spinner size={{ base: "md", md: "lg" }} color={t.accentHex} />
            </Flex>
          ) : departmentStore.error ? (
            <Box p={{ base: 3, md: 4 }}>
              <Box
                p={{ base: 3, md: 4 }}
                bg={errorBg}
                borderRadius="14px"
                borderWidth="1px"
                borderColor={errorBorder}
              >
                <Text
                  color={errorText}
                  textAlign="center"
                  fontSize={{ base: "sm", md: "md" }}
                >
                  {departmentStore.error}
                </Text>
              </Box>
            </Box>
          ) : departmentStore.departments.length === 0 ? (
            <Box p={{ base: 4, md: 6 }}>
              <Box
                p={{ base: 6, md: 10 }}
                textAlign="center"
                bg={t.subtleSurfaceBg}
                borderRadius="16px"
                borderWidth="1px"
                borderColor={t.borderColor}
                borderStyle="dashed"
              >
                <Icon as={FiHash} boxSize={{ base: 8, md: 10 }} color={t.mutedColor} mb={3} />

                <Text
                  fontSize={{ base: "md", md: "lg" }}
                  fontWeight="800"
                  color={t.headingColor}
                >
                  No departments found
                </Text>

                <Text
                  fontSize={{ base: "xs", md: "sm" }}
                  color={t.mutedColor}
                  mt={1.5}
                >
                  {departmentStore.scopeNotice || (searchTerm ? "No departments match this search." : companyName
                    ? `No departments have been created for ${companyName} yet.`
                    : "Please select a company to view its departments.")}
                </Text>

                {companyId && canManageDepartments ? (
                  <Button
                    leftIcon={<AddIcon />}
                    size="sm"
                    mt={4}
                    borderRadius="full"
                    px={5}
                    bg={t.accentHex}
                    color="white"
                    onClick={handleCreate}
                  >
                    Create department
                  </Button>
                ) : null}
              </Box>
            </Box>
          ) : (
            <>
              <MobileCards />
              <DesktopTable />
              <Pagination />
            </>
          )}
        </Box>
      </Box>
      </>
      )}

      <AddDepartmentModal
        isOpen={isOpen}
        onClose={() => {
          setSelectedDept(null);
          onClose();
        }}
        initialData={selectedDept}
        companyId={companyId}
        companyName={companyName}
        onSaved={handleSaved}
      />

      <Modal
        isOpen={isHeadOpen}
        onClose={() => {
          setHeadDept(null);
          setDepartmentHeadId("");
          onHeadClose();
        }}
        isCentered
        size={{ base: "xs", md: "lg" }}
      >
        <ModalOverlay backdropFilter="blur(10px)" />
        <ModalContent className="apk-bottom-sheet" mx={{ base: 0, md: 4 }} rounded="2xl" bg={modalBg}>
          <ModalHeader>Assign Department Head</ModalHeader>
          <ModalCloseButton color={modalCloseBtnColor} />
          <ModalBody>
            <VStack align="stretch" spacing={4}>
              <Box>
                <Text fontSize="sm" color={mutedTextColor}>
                  Department
                </Text>
                <Text fontWeight="800" color={headingColor}>
                  {headDept?.departmentName || "--"}
                </Text>
              </Box>

              <Box>
                <Text mb={2} fontSize="sm" fontWeight="700">
                  Department Head
                </Text>
                <Select
                  value={departmentHeadId}
                  onChange={(event) => setDepartmentHeadId(event.target.value)}
                  aria-label="Department head"
                  isDisabled={isHeadCandidatesLoading}
                >
                  <option value="">{isHeadCandidatesLoading ? "Loading employees..." : "No department head"}</option>
                  {headCandidates.map((user: any) => (
                    <option key={user._id} value={user._id}>
                      {user.name || user.username} - {user.username} ({formatRoleLabel(user.role)})
                    </option>
                  ))}
                </Select>
              </Box>

              <Box p={3} borderRadius="xl" bg={softBg} borderWidth="1px" borderColor={subtleBorderColor}>
                <Text fontSize="xs" color={mutedTextColor}>
                  This assigns responsibility for the department without changing the person's employee department. Existing HR roles are preserved.
                </Text>
              </Box>
              {headError ? <Alert status="error"><AlertIcon />{headError}</Alert> : null}
            </VStack>
          </ModalBody>
          <ModalFooter gap={3}>
            <Button
              variant="ghost"
              borderRadius="full"
              onClick={() => {
                setHeadDept(null);
                setDepartmentHeadId("");
                onHeadClose();
              }}
            >
              Cancel
            </Button>
            <Button
              borderRadius="full"
              px={5}
              bg={t.accentHex}
              color="white"
              _hover={{ opacity: 0.92 }}
              onClick={confirmAssignHead}
              isLoading={departmentStore.isSubmitting}
              leftIcon={<Icon as={FiUserCheck} />}
            >
              Save Head
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <DashboardDrawer
        isOpen={isTeamsOpen}
        onClose={() => {
          setTeamsDept(null);
          resetTeamForm();
          onTeamsClose();
        }}
        titlePrefix="Teams in"
        titleSuffix={teamsDept?.departmentName || "Department"}
        subtitle="Optional teams inside this department"
        maxW={{ base: "100%", md: "60%", lg: "40%" }}
      >
        <VStack align="stretch" spacing={5}>
              {teamError ? <Alert status="error"><AlertIcon />{teamError}</Alert> : null}
              {canManageDepartments ? (
                <Box p={4} borderWidth="1px" borderColor={borderColor} borderRadius="xl" bg={softBg}>
                  <Text fontWeight="800" color={textColor} mb={3}>
                    {teamForm.id ? "Edit team" : "Add team"}
                  </Text>
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm">Team Name</FormLabel>
                      <Input
                        value={teamForm.name}
                        placeholder="Fullstack Team"
                        onChange={(event) =>
                          setTeamForm((prev) => ({ ...prev, name: event.target.value }))
                        }
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="sm">Code</FormLabel>
                      <Input
                        value={teamForm.code}
                        placeholder="FS"
                        onChange={(event) =>
                          setTeamForm((prev) => ({ ...prev, code: event.target.value }))
                        }
                      />
                    </FormControl>
                  </SimpleGrid>
                  <FormControl mt={3}>
                    <FormLabel fontSize="sm">Description</FormLabel>
                    <Textarea
                      value={teamForm.description}
                      placeholder="Optional team description"
                      rows={3}
                      onChange={(event) =>
                        setTeamForm((prev) => ({ ...prev, description: event.target.value }))
                      }
                    />
                  </FormControl>
                  <HStack mt={4} justify="flex-end" flexWrap="wrap" gap={2}>
                    <FormControl w="auto" mr="auto" display="flex" alignItems="center"><FormLabel htmlFor="department-team-active" mb={0} fontSize="sm">Active</FormLabel><Switch id="department-team-active" isChecked={teamForm.isActive} onChange={event => setTeamForm(prev => ({ ...prev, isActive: event.target.checked }))} /></FormControl>
                    <Button size="sm" variant="ghost" onClick={resetTeamForm}>
                      Clear
                    </Button>
                    <Button
                      size="sm"
                      colorScheme="purple"
                      leftIcon={<Icon as={FiPlus} />}
                      isDisabled={!teamForm.name.trim()}
                      isLoading={departmentStore.isSubmitting}
                      onClick={handleSaveTeam}
                    >
                      {teamForm.id ? "Update Team" : "Add Team"}
                    </Button>
                  </HStack>
                </Box>
              ) : null}

              {getDepartmentTeams(teamsDept).length === 0 ? (
                <Box p={6} textAlign="center" bg={emptyStateBg} borderRadius="xl">
                  <Text fontWeight="700">No teams added yet.</Text>
                  <Text mt={1} fontSize="sm" color={mutedTextColor}>
                    Teams are optional. Add them only where a department needs smaller groups.
                  </Text>
                </Box>
              ) : (
                <VStack align="stretch" spacing={3}>
                  {getDepartmentTeams(teamsDept).map((team: any) => (
                    <Box
                      key={team._id}
                      p={4}
                      borderWidth="1px"
                      borderColor={borderColor}
                      borderRadius="xl"
                      bg={cardBg}
                    >
                      <Flex justify="space-between" gap={3} align="flex-start">
                        <Box minW={0}>
                          <HStack spacing={2} flexWrap="wrap">
                            <Text fontWeight="800" color={textColor}>
                              {team.name}
                            </Text>
                            {team.code ? (
                              <Badge colorScheme="purple" borderRadius="full">
                                {team.code}
                              </Badge>
                            ) : null}
                            {team.isActive === false ? (
                              <Badge colorScheme="orange" borderRadius="full">
                                Inactive
                              </Badge>
                            ) : null}
                          </HStack>
                          {team.description ? (
                            <Text mt={1} fontSize="sm" color={mutedTextColor}>
                              {team.description}
                            </Text>
                          ) : null}
                        </Box>

                        {canManageDepartments ? (
                          <HStack spacing={1}>
                            <IconButton
                              aria-label="Edit team"
                              icon={<Icon as={FiEdit2} />}
                              size="sm"
                              variant="ghost"
                              colorScheme="blue"
                              onClick={() => handleEditTeam(team)}
                            />
                            <IconButton
                              aria-label="Delete team"
                              icon={<Icon as={FiTrash2} />}
                              size="sm"
                              variant="ghost"
                              colorScheme="red"
                              isLoading={departmentStore.isSubmitting}
                              onClick={() => setDeleteTeamId(String(team._id || ""))}
                            />
                          </HStack>
                        ) : null}
                      </Flex>
                    </Box>
                  ))}
                </VStack>
              )}
            </VStack>
      </DashboardDrawer>

      <ConfirmationModal isOpen={Boolean(deleteTeamId)} onClose={() => { if (!departmentStore.isSubmitting) setDeleteTeamId(""); }} onConfirm={() => handleDeleteTeam(deleteTeamId)} title="Delete team?" description="Delete this team from the department? Employees, HR scope and policy assignments must be moved or ended first." confirmText="Delete team" isLoading={departmentStore.isSubmitting} tone="danger" />

      <DashboardDrawer
        isOpen={isEmployeesOpen}
        onClose={() => {
          setEmployeesDept(null);
          setDepartmentEmployees([]);
          onEmployeesClose();
        }}
        titlePrefix="Employees in"
        titleSuffix={employeesDept?.departmentName || "Department"}
        subtitle={`${departmentEmployeesPagination.total || 0} employees found`}
        maxW={{ base: "100%", md: "80%", xl: "60%" }}
        footerContent={
          <Flex w="full" justify="space-between" align="center" gap={3}>
            <Text fontSize="sm" color={mutedTextColor}>
              Page {departmentEmployeesPage} of {departmentEmployeesPagination.totalPages || 1}
            </Text>
            <HStack>
              <Button
                size="sm"
                variant="outline"
                isDisabled={departmentEmployeesPage <= 1 || isDepartmentEmployeesLoading}
                onClick={() => fetchDepartmentEmployees(employeesDept, departmentEmployeesPage - 1)}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="outline"
                isDisabled={
                  departmentEmployeesPage >= (departmentEmployeesPagination.totalPages || 1) ||
                  isDepartmentEmployeesLoading
                }
                onClick={() => fetchDepartmentEmployees(employeesDept, departmentEmployeesPage + 1)}
              >
                Next
              </Button>
            </HStack>
          </Flex>
        }
      >
        <Box py={5}>
            {isDepartmentEmployeesLoading ? (
              <Flex justify="center" py={10}>
                <Spinner color="blue.500" />
              </Flex>
            ) : departmentEmployees.length === 0 ? (
              <Box p={6} textAlign="center" bg={emptyStateBg} borderRadius="xl">
                <Text fontWeight="700">No employees found in this department.</Text>
              </Box>
            ) : (
              <Box borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" overflowX="auto">
                <Table size="sm">
                  <Thead bg={t.tableHeadBg}>
                    <Tr>
                      <Th>Employee</Th>
                      <Th>Role</Th>
                      <Th>Team</Th>
                      <Th>Office Location</Th>
                      <Th>Status</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {departmentEmployees.map((user: any) => (
                      <Tr key={user._id}>
                        <Td>
                          <VStack align="start" spacing={0.5}>
                            <Text fontWeight="700">{user.name || "--"}</Text>
                            <Text fontSize="xs" color={mutedTextColor}>
                              {user.username || "--"}
                            </Text>
                          </VStack>
                        </Td>
                        <Td>{formatRoleLabel(user.role)}</Td>
                        <Td>{user.team || "--"}</Td>
                        <Td>
                          {user.officeLocationName ||
                            user.officeLocation?.name ||
                            [user.city, user.state].filter(Boolean).join(", ") ||
                            "--"}
                        </Td>
                        <Td>
                          <Badge colorScheme={user.status === "ACTIVE" ? "green" : user.status === "INACTIVE" ? "red" : "orange"}>
                            {user.status || "Pending"}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </Box>
            )}
        </Box>

      </DashboardDrawer>

      <Modal
        isOpen={isArchiveOpen}
        onClose={handleArchiveClose}
        isCentered
        size={{ base: "xs", md: "lg" }}
      >
        <ModalOverlay />

        <ModalContent className="apk-bottom-sheet" mx={{ base: 0, md: 4 }} borderRadius="md" bg={modalBg}>
          <ModalHeader fontSize={{ base: "lg", md: "xl" }}>
            Archive Department
          </ModalHeader>

          <ModalCloseButton color={modalCloseBtnColor} />

          <ModalBody pb={2}>
            {isArchiveImpactLoading ? (
              <Flex align="center" justify="center" direction="column" py={10} gap={3}>
                <Spinner color="orange.500" />
                <Text color={modalTextColor} fontSize="sm">
                  Checking department dependencies...
                </Text>
              </Flex>
            ) : (
              <VStack align="stretch" spacing={4}>
                {archiveImpactError ? (
                  <Box
                    bg={errorBg}
                    borderWidth="1px"
                    borderColor={errorBorder}
                    borderRadius="md"
                    p={3}
                  >
                    <HStack align="start">
                      <Icon as={FiAlertCircle} color={errorText} mt={0.5} />
                      <Text color={errorText} fontSize="sm">
                        {archiveImpactError}
                      </Text>
                    </HStack>
                  </Box>
                ) : null}

                {archiveImpact ? (
                  <>
                    <Box>
                      <Text color={headingColor} fontWeight="700">
                        {archiveImpact.department.departmentName}
                      </Text>
                      <Text color={modalTextColor} fontSize="sm">
                        {archiveImpact.department.code || "No department code"}
                      </Text>
                    </Box>

                    {archiveImpact.blockers.length > 0 ? (
                      <VStack align="stretch" spacing={2}>
                        <Text color={headingColor} fontSize="sm" fontWeight="700">
                          Resolve these dependencies before archiving
                        </Text>
                        {archiveImpact.blockers.map((blocker) => (
                          <Flex
                            key={blocker.key}
                            align="start"
                            gap={3}
                            borderWidth="1px"
                            borderColor={errorBorder}
                            borderRadius="md"
                            p={3}
                          >
                            <Icon as={FiAlertCircle} color={errorText} mt={0.5} />
                            <Box flex="1" minW={0}>
                              <HStack justify="space-between" align="start">
                                <Text color={textColor} fontSize="sm" fontWeight="700">
                                  {blocker.label}
                                </Text>
                                <Badge colorScheme="red">{blocker.count}</Badge>
                              </HStack>
                              <Text color={modalTextColor} fontSize="xs" mt={1}>
                                {blocker.resolution}
                              </Text>
                              {blocker.key === "employees" && archiveId ? (
                                <Button
                                  size="sm"
                                  colorScheme="blue"
                                  variant="outline"
                                  mt={3}
                                  rightIcon={<Icon as={FiArrowRight} />}
                                  onClick={openDepartmentTransfer}
                                >
                                  Transfer Employees
                                </Button>
                              ) : null}
                            </Box>
                          </Flex>
                        ))}
                      </VStack>
                    ) : (
                      <Box
                        bg={modalSuccessBg}
                        borderWidth="1px"
                        borderColor={modalSuccessBorder}
                        borderRadius="md"
                        p={3}
                      >
                        <Text color={textColor} fontSize="sm" fontWeight="700">
                          No active dependencies block this archive.
                        </Text>
                      </Box>
                    )}

                    <SimpleGrid columns={2} spacing={3}>
                      <Box borderWidth="1px" borderColor={borderColor} borderRadius="md" p={3}>
                        <Text color={modalTextColor} fontSize="xs">
                          Teams archived
                        </Text>
                        <Text color={textColor} fontWeight="700">
                          {archiveImpact.effects.teamsArchivedWithDepartment}
                        </Text>
                      </Box>
                      <Box borderWidth="1px" borderColor={borderColor} borderRadius="md" p={3}>
                        <Text color={modalTextColor} fontSize="xs">
                          Reporting lines changed
                        </Text>
                        <Text color={textColor} fontWeight="700">
                          {archiveImpact.effects.reportingManagersChanged}
                        </Text>
                      </Box>
                    </SimpleGrid>

                    <Text color={modalTextColor} fontSize="xs">
                      Historical records and department details are preserved. The
                      department will be removed from active selections.
                    </Text>

                    <FormControl
                      isRequired
                      isDisabled={!archiveImpact.canArchive}
                    >
                      <FormLabel fontSize="sm">Archive reason</FormLabel>
                      <Textarea
                        value={archiveReason}
                        onChange={(event) => setArchiveReason(event.target.value)}
                        placeholder="Why is this department being archived?"
                        resize="vertical"
                        minH="88px"
                      />
                      <Text color={modalTextColor} fontSize="xs" mt={1}>
                        Minimum 3 characters. This reason is retained for audit history.
                      </Text>
                    </FormControl>
                  </>
                ) : archiveImpactError ? (
                  <Button
                    alignSelf="start"
                    size="sm"
                    variant="outline"
                    onClick={() => archiveId && handleArchiveClick(archiveId)}
                  >
                    Retry
                  </Button>
                ) : null}
              </VStack>
            )}
          </ModalBody>

          <ModalFooter
            gap={3}
            flexDirection={{ base: "column-reverse", sm: "row" }}
          >
            <Button
              variant="ghost"
              onClick={handleArchiveClose}
              isDisabled={departmentStore.isSubmitting}
              width={{ base: "100%", sm: "auto" }}
            >
              Cancel
            </Button>

            <Button
              colorScheme="orange"
              onClick={confirmArchive}
              isLoading={departmentStore.isSubmitting}
              isDisabled={
                isArchiveImpactLoading ||
                !archiveImpact?.canArchive ||
                archiveReason.trim().length < 3
              }
              leftIcon={<Icon as={FiArchive} />}
              width={{ base: "100%", sm: "auto" }}
            >
              Archive
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <DepartmentClosureDrawer
        isOpen={isTransferOpen}
        onClose={closeDepartmentTransfer}
        departmentId={archiveId}
        onTransferred={handleEmployeesTransferred}
      />
    </Box>
  );
};

export default observer(DepartmentTable);
