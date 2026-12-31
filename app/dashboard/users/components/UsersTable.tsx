"use client";

import {
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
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
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import {
  FiBriefcase,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiEye,
  FiFileText,
  FiList,
  FiMail,
  FiMapPin,
  FiMoreVertical,
  FiSearch,
  FiShield,
  FiTable,
  FiTrash2,
  FiUserCheck,
  FiUserPlus,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import AppSelect from "../../../component/common/AppSelect/AppSelect";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

type Props = {
  users: any[];
  loading: boolean;
  pagination: any;
  search: string;
  setSearch: (v: string) => void;
  page: number;
  setPage: (v: number) => void;
  listTabs: any[];
  listTab: string;
  setListTab: (v: string) => void;
  activeTabIndex: number;
  activeTabLabel: string;
  tableHeadBg: string;
  borderColor: string;
  muted: string;
  onEdit: (user: any) => void;
  onView: (user: any) => void;
  onDelete?: (user: any) => void;
  onToggleStatus?: (user: any) => void;
  statusUpdatingId?: string | null;
  formatRoleLabel: (role: string) => string;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  officeLocationOptions?: { label: string; value: string; isDisabled?: boolean }[];
  locationFilter?: string;
  setLocationFilter?: (v: string) => void;
  onResetFilters?: () => void;
  onChangeManager?: (user: any) => void;
  onProfileDetails: (user: any) => void;
  showUserSourceTabs?: boolean;
  userSourceTab?: "all" | "manual" | "public_enrolled";
  setUserSourceTab?: (v: "all" | "manual" | "public_enrolled") => void;
  isPublicEnrolledUser?: (user: any) => boolean;
};

const getUserStatusMeta = (user: any) => {
  const normalizedStatus = String(user?.status || "").trim().toUpperCase();
  if (normalizedStatus === "INACTIVE" || user?.isEnabled === false || user?.is_enabled === false) {
    return { label: "Inactive", colorScheme: "red", dotColor: "red.400" };
  }
  if (
    normalizedStatus === "ACTIVE" ||
    (!normalizedStatus && (user?.isEnabled === true || user?.is_enabled === true))
  ) {
    return { label: "Active", colorScheme: "green", dotColor: "green.400" };
  }
  return { label: "Pending", colorScheme: "orange", dotColor: "orange.400" };
};

const getOfficeLocationDisplay = (user: any) =>
  user?.officeLocationName || user?.officeLocation?.name || "";

const getOfficeLocationPlace = (user: any) => {
  const location = user?.officeLocation || {};
  return [location.city || user?.city, location.state || user?.state].filter(Boolean).join(", ");
};

const getDepartmentLabel = (user: any) =>
  (typeof user?.department === "string"
    ? user.department.trim()
    : user?.department?.departmentName) || "--";

const getTeamLabel = (user: any) =>
  (typeof user?.team === "string" ? user.team.trim() : user?.team?.name) || "";

const UsersTable = observer(({
  users,
  loading,
  pagination,
  search,
  setSearch,
  page,
  setPage,
  listTabs,
  setListTab,
  activeTabIndex,
  activeTabLabel,
  muted,
  onEdit,
  onView,
  onDelete,
  onToggleStatus,
  statusUpdatingId,
  formatRoleLabel,
  canEdit = true,
  canDelete = false,
  canToggleStatus = false,
  officeLocationOptions = [],
  locationFilter = "",
  setLocationFilter,
  onResetFilters,
  onChangeManager,
  onProfileDetails,
  showUserSourceTabs = false,
  userSourceTab = "all",
  setUserSourceTab,
  isPublicEnrolledUser,
}: Props) => {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "list">("table");
  const totalCount = Number(pagination?.total ?? users.length ?? 0);
  const totalPages = Math.max(1, Number(pagination?.totalPages || 1));

  const clearAll = () => {
    setSearch("");
    setLocationFilter?.("");
    onResetFilters?.();
    setPage(1);
  };

  return (
    <Box
      bg={t.surfaceBg}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius="18px"
      overflow="hidden"
      boxShadow={t.cardShadow}
      minW={0}
    >
      {/* Unified Enterprise Directory Toolbar (Matches Super Admin Companies Directory) */}
      <Box px={{ base: 3.5, md: 5 }} py={3.5} borderBottomWidth="1px" borderColor={t.borderColor}>
        <Flex
          justify="space-between"
          align={{ base: "stretch", xl: "center" }}
          gap={3}
          direction={{ base: "column", xl: "row" }}
        >
          <Flex
            gap={2.5}
            direction={{ base: "column", md: "row" }}
            align={{ base: "stretch", md: "center" }}
            flex="1"
            minW={0}
            wrap="wrap"
          >
            <InputGroup size="sm" maxW={{ base: "100%", md: "260px" }}>
              <InputLeftElement pointerEvents="none" h="36px">
                <Icon as={FiSearch} color={t.mutedColor} />
              </InputLeftElement>
              <Input
                h="36px"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email, role..."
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

            {/* Role Filter Capsule */}
            <Box
              overflowX="auto"
              maxW="100%"
              css={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}
            >
              <HStack
                spacing={1}
                bg={t.subtleSurfaceBg}
                p={1}
                borderRadius="full"
                borderWidth="1px"
                borderColor={t.borderColor}
                w="max-content"
              >
                {listTabs.map((tab, index) => {
                  const isActive = index === activeTabIndex;
                  return (
                    <Button
                      key={tab.value}
                      size="xs"
                      h="26px"
                      borderRadius="full"
                      px={3}
                      variant={isActive ? "solid" : "ghost"}
                      colorScheme={isActive ? "blue" : "gray"}
                      onClick={() => {
                        setListTab(tab.value || "user");
                        setPage(1);
                      }}
                    >
                      {tab.label}
                    </Button>
                  );
                })}
              </HStack>
            </Box>

            {showUserSourceTabs && (
              <HStack
                spacing={1}
                bg={t.subtleSurfaceBg}
                p={1}
                borderRadius="full"
                borderWidth="1px"
                borderColor={t.borderColor}
                w="max-content"
              >
                {(
                  [
                    { value: "all", label: "All" },
                    { value: "manual", label: "Manual" },
                    { value: "public_enrolled", label: "Linked" },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.value}
                    size="xs"
                    h="26px"
                    borderRadius="full"
                    px={3}
                    variant={userSourceTab === opt.value ? "solid" : "ghost"}
                    colorScheme={userSourceTab === opt.value ? (opt.value === "public_enrolled" ? "purple" : "blue") : "gray"}
                    onClick={() => {
                      setUserSourceTab?.(opt.value);
                      setPage(1);
                    }}
                  >
                    {opt.label}
                  </Button>
                ))}
              </HStack>
            )}

            <AppSelect
              size="sm"
              h="36px"
              value={locationFilter}
              onChange={(event) => {
                setLocationFilter?.(event.target.value);
                setPage(1);
              }}
              borderRadius="full"
              isDisabled={officeLocationOptions.length === 0}
              w={{ base: "full", md: "168px" }}
              bg={t.subtleSurfaceBg}
              borderColor={t.borderColor}
            >
              <option value="">All Locations</option>
              {officeLocationOptions.map((location) => (
                <option key={location.value} value={location.value} disabled={location.isDisabled}>
                  {location.label}
                </option>
              ))}
            </AppSelect>

            {(search || locationFilter) && (
              <Button
                size="xs"
                h="30px"
                variant="ghost"
                borderRadius="full"
                leftIcon={<FiX />}
                color={t.mutedColor}
                onClick={clearAll}
              >
                Clear
              </Button>
            )}
          </Flex>

          <HStack spacing={3} justify={{ base: "space-between", xl: "flex-end" }} flexShrink={0}>
            <Text fontSize="xs" color={t.mutedColor} fontWeight="700" whiteSpace="nowrap">
              {totalCount}{" "}
              {activeTabLabel.trim().toLowerCase() === "all"
                ? totalCount === 1
                  ? "account"
                  : "accounts"
                : `${activeTabLabel.toLowerCase()}${totalCount !== 1 && !activeTabLabel.toLowerCase().endsWith("s") ? "s" : ""}`}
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

        {showUserSourceTabs && userSourceTab === "public_enrolled" && (
          <Box
            mt={3}
            px={3.5}
            py={2}
            bg={t.subtleSurfaceBg}
            borderRadius="12px"
            borderWidth="1px"
            borderColor="purple.400"
          >
            <Text fontSize="xs" color={t.bodyColor} fontWeight="500">
              These employees self-enrolled via public course access. You can view their profiles but cannot edit or delete them.
            </Text>
          </Box>
        )}
      </Box>

      {/* Body: Loading / Empty / Table or Compact List */}
      {loading ? (
        <Flex py={14} justify="center" align="center" direction="column" gap={3}>
          <Spinner size="lg" thickness="3px" speed="0.65s" color="blue.500" />
          <Text color={t.mutedColor} fontSize="sm" fontWeight="600">
            Loading employees...
          </Text>
        </Flex>
      ) : users.length === 0 ? (
        <Flex direction="column" align="center" justify="center" p={10} textAlign="center" minH="240px">
          <Flex w="56px" h="56px" bg={t.pillBg} color={t.pillColor} borderRadius="18px" align="center" justify="center" mb={4}>
            <Icon as={FiSearch} boxSize={6} />
          </Flex>
          <Text fontWeight="800" fontSize="lg" color={t.headingColor}>
            No employees found
          </Text>
          <Text mt={1.5} color={t.mutedColor} maxW="md" fontSize="sm">
            No employees match the current search, role tab, or location filter.
          </Text>
          {(search || locationFilter) && (
            <Button mt={4} size="sm" colorScheme="blue" variant="outline" borderRadius="full" onClick={clearAll} leftIcon={<FiSearch />}>
              Clear Filters
            </Button>
          )}
        </Flex>
      ) : (
        <>
          {/* Desktop Table Mode (lg+ when Table selected) */}
          {viewMode === "table" && (
            <Box display={{ base: "none", lg: "block" }}>
              <TableContainer overflowX="auto" className="customScrollBar">
                <Table size="md">
                  <Thead bg={t.tableHeadBg}>
                    <Tr>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Employee</Th>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Organization</Th>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Role</Th>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Reporting Manager</Th>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em">Status</Th>
                      <Th fontSize="11px" color={t.mutedColor} py={3.5} letterSpacing="0.06em" textAlign="right">Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {users.map((user: any) => {
                      const statusMeta = getUserStatusMeta(user);
                      const manager = user.reportingManager;
                      const deptName = getDepartmentLabel(user);
                      const teamName = getTeamLabel(user);
                      const officeLoc = getOfficeLocationDisplay(user) || getOfficeLocationPlace(user);
                      const restricted = Boolean(isPublicEnrolledUser?.(user));

                      return (
                        <Tr
                          key={user._id}
                          _hover={{ bg: t.hoverSurfaceBg }}
                          transition="background 0.15s ease"
                        >
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <HStack spacing={3}>
                              <Box w="3.5px" h="36px" borderRadius="full" bg={t.accentHex} flexShrink={0} />
                              <Avatar
                                size="sm"
                                name={user.name || "Employee"}
                                src={user?.pic?.url || (typeof user?.pic === "string" ? user.pic : undefined)}
                                bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
                                color="white"
                                borderRadius="10px"
                                fontWeight="700"
                              />
                              <Box minW={0} maxW="230px">
                                <Text fontWeight="700" fontSize="sm" color={t.headingColor} noOfLines={1}>
                                  {user.name || "--"}
                                </Text>
                                <HStack spacing={1.5} mt={0.5} minW={0}>
                                  <Text fontSize="xs" color={muted} noOfLines={1}>
                                    {user.username || "No email"}
                                  </Text>
                                  {user.code ? (
                                    <Text fontSize="11px" color={t.mutedColor} fontFamily="mono" fontWeight="600" flexShrink={0}>
                                      #{user.code}
                                    </Text>
                                  ) : null}
                                </HStack>
                              </Box>
                            </HStack>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <Box maxW="210px">
                              <HStack spacing={1.5} color={t.bodyColor}>
                                <Icon as={FiBriefcase} color="purple.400" boxSize="12px" flexShrink={0} />
                                <Text fontSize="xs" fontWeight="600" noOfLines={1}>
                                  {deptName}
                                  {teamName ? ` • ${teamName}` : ""}
                                </Text>
                              </HStack>
                              <HStack spacing={1.5} color={muted} mt={0.5}>
                                <Icon as={FiMapPin} boxSize="11px" flexShrink={0} />
                                <Text fontSize="11px" noOfLines={1}>
                                  {officeLoc || "No office location"}
                                </Text>
                              </HStack>
                            </Box>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <Badge
                              bg={t.pillBg}
                              color={t.pillColor}
                              borderRadius="full"
                              px={2.5}
                              py={0.5}
                              fontSize="11px"
                              fontWeight="700"
                              textTransform="capitalize"
                            >
                              {formatRoleLabel(user.role)}
                            </Badge>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            {manager ? (
                              <Box maxW="190px">
                                <Text fontSize="xs" fontWeight="700" color={t.headingColor} noOfLines={1}>
                                  {manager.name || manager.username || "Manager"}
                                </Text>
                                {manager.username ? (
                                  <Text fontSize="11px" color={muted} noOfLines={1}>
                                    {manager.username}
                                  </Text>
                                ) : null}
                              </Box>
                            ) : (
                              <Text fontSize="xs" color={muted} fontStyle="italic">
                                Not assigned
                              </Text>
                            )}
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <Badge
                              colorScheme={statusMeta.colorScheme}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              py={0.5}
                              fontSize="xs"
                              display="inline-flex"
                              alignItems="center"
                              gap={1.5}
                            >
                              <Box w="6px" h="6px" borderRadius="full" bg={statusMeta.dotColor} />
                              {statusMeta.label}
                            </Badge>
                          </Td>
                          <Td py={3.5} textAlign="right" borderColor={t.subtleBorderColor}>
                            <HStack spacing={2} justify="flex-end" align="center">
                              <Tooltip label="Extended Profile" hasArrow>
                                <IconButton
                                  aria-label="Profile"
                                  icon={<FiFileText />}
                                  size="xs"
                                  w="30px"
                                  h="30px"
                                  borderRadius="lg"
                                  variant="ghost"
                                  colorScheme="purple"
                                  onClick={() => onProfileDetails(user)}
                                />
                              </Tooltip>
                              <Tooltip label="View Details" hasArrow>
                                <IconButton
                                  aria-label="View"
                                  icon={<FiEye />}
                                  size="xs"
                                  w="30px"
                                  h="30px"
                                  borderRadius="lg"
                                  variant="ghost"
                                  colorScheme="blue"
                                  onClick={() => onView(user)}
                                />
                              </Tooltip>
                              {canEdit && !restricted && (
                                <Tooltip label="Edit Employee" hasArrow>
                                  <IconButton
                                    aria-label="Edit"
                                    icon={<FiEdit2 />}
                                    size="xs"
                                    w="30px"
                                    h="30px"
                                    borderRadius="lg"
                                    variant="ghost"
                                    colorScheme="blue"
                                    onClick={() => onEdit(user)}
                                  />
                                </Tooltip>
                              )}
                              {onChangeManager && !restricted && (
                                <Tooltip label="Change Manager" hasArrow>
                                  <IconButton
                                    aria-label="Change Manager"
                                    icon={<FiUserPlus />}
                                    size="xs"
                                    w="30px"
                                    h="30px"
                                    borderRadius="lg"
                                    variant="ghost"
                                    colorScheme="orange"
                                    onClick={() => onChangeManager(user)}
                                  />
                                </Tooltip>
                              )}
                              {canToggleStatus && (
                                <Tooltip label={statusMeta.label !== "Inactive" ? "Deactivate" : "Activate"} hasArrow>
                                  <IconButton
                                    aria-label={statusMeta.label !== "Inactive" ? "Deactivate" : "Activate"}
                                    icon={<FiShield />}
                                    size="xs"
                                    w="30px"
                                    h="30px"
                                    borderRadius="lg"
                                    variant="ghost"
                                    colorScheme={statusMeta.label !== "Inactive" ? "orange" : "green"}
                                    isLoading={statusUpdatingId === user._id}
                                    onClick={() => onToggleStatus?.(user)}
                                  />
                                </Tooltip>
                              )}
                              {canDelete && !restricted && (
                                <Box
                                  pl={3}
                                  ml={1}
                                  borderLeftWidth="1px"
                                  borderColor={t.borderColor}
                                  display="inline-flex"
                                  alignItems="center"
                                >
                                  <Tooltip label="Delete" hasArrow>
                                    <IconButton
                                      aria-label="Delete"
                                      icon={<FiTrash2 />}
                                      size="xs"
                                      w="30px"
                                      h="30px"
                                      borderRadius="lg"
                                      variant="ghost"
                                      colorScheme="red"
                                      onClick={() => onDelete?.(user)}
                                    />
                                  </Tooltip>
                                </Box>
                              )}
                            </HStack>
                          </Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* Compact List View (Compact selected on Desktop OR always on Tablet/Mobile < lg) */}
          <VStack
            display={viewMode === "list" ? "flex" : { base: "flex", lg: "none" }}
            spacing={0}
            align="stretch"
            divider={<Divider borderColor={t.subtleBorderColor} />}
          >
            {users.map((user: any) => {
              const statusMeta = getUserStatusMeta(user);
              const manager = user.reportingManager;
              const deptName = getDepartmentLabel(user);
              const teamName = getTeamLabel(user);
              const officeLoc = getOfficeLocationDisplay(user) || getOfficeLocationPlace(user);
              const restricted = Boolean(isPublicEnrolledUser?.(user));

              return (
                <Flex
                  key={user._id}
                  px={{ base: 3.5, md: 5 }}
                  py={3.5}
                  align={{ base: "flex-start", md: "center" }}
                  justify="space-between"
                  direction={{ base: "column", md: "row" }}
                  gap={3}
                  borderLeftWidth="4px"
                  borderLeftColor={t.accentHex}
                  _hover={{ bg: t.hoverSurfaceBg }}
                  transition="background 0.15s ease"
                  minW={0}
                >
                  <HStack spacing={3} minW={0} flex="1" w="full">
                    <Avatar
                      size="md"
                      name={user.name || "Employee"}
                      src={user?.pic?.url || (typeof user?.pic === "string" ? user.pic : undefined)}
                      bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
                      color="white"
                      borderRadius="12px"
                      fontWeight="bold"
                      flexShrink={0}
                    />
                    <Box minW={0} flex="1">
                      <HStack spacing={2} wrap="wrap">
                        <Text fontWeight="800" fontSize="sm" color={t.headingColor} noOfLines={1}>
                          {user.name || "--"}
                        </Text>
                        <Badge
                          bg={t.pillBg}
                          color={t.pillColor}
                          borderRadius="full"
                          px={2}
                          py={0.5}
                          fontSize="10px"
                          textTransform="capitalize"
                        >
                          {formatRoleLabel(user.role)}
                        </Badge>
                        {user.code ? (
                          <Text fontSize="11px" color={t.mutedColor} fontFamily="mono" fontWeight="600">
                            #{user.code}
                          </Text>
                        ) : null}
                      </HStack>
                      <HStack spacing={3} mt={1} fontSize="xs" color={t.mutedColor} flexWrap="wrap">
                        <HStack spacing={1} maxW={{ base: "220px", sm: "240px" }}>
                          <Icon as={FiMail} boxSize="11px" flexShrink={0} />
                          <Text isTruncated>{user.username || "No email"}</Text>
                        </HStack>
                        <HStack spacing={1}>
                          <Icon as={FiBriefcase} boxSize="11px" flexShrink={0} />
                          <Text noOfLines={1}>
                            {deptName}
                            {teamName ? ` • ${teamName}` : ""}
                          </Text>
                        </HStack>
                        {officeLoc ? (
                          <HStack spacing={1}>
                            <Icon as={FiMapPin} boxSize="11px" flexShrink={0} />
                            <Text noOfLines={1}>{officeLoc}</Text>
                          </HStack>
                        ) : null}
                        <HStack spacing={1}>
                          <Icon as={FiUserCheck} boxSize="11px" flexShrink={0} />
                          <Text noOfLines={1}>
                            {manager?.name || manager?.username || "No manager"}
                          </Text>
                        </HStack>
                      </HStack>
                    </Box>
                  </HStack>

                  <Flex
                    align={{ base: "stretch", md: "center" }}
                    direction={{ base: "column", md: "row" }}
                    gap={2}
                    flexShrink={0}
                    w={{ base: "full", md: "auto" }}
                    pt={{ base: 2, md: 0 }}
                    borderTopWidth={{ base: "1px", md: "0" }}
                    borderColor={t.subtleBorderColor}
                  >
                    <HStack spacing={1.5} flexWrap="wrap">
                      <Badge
                        colorScheme={statusMeta.colorScheme}
                        variant="subtle"
                        borderRadius="full"
                        px={2.5}
                        py={0.5}
                        fontSize="10px"
                        fontWeight="700"
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                      >
                        <Box w="5px" h="5px" borderRadius="full" bg={statusMeta.dotColor} />
                        {statusMeta.label}
                      </Badge>
                      <Badge
                        variant="subtle"
                        colorScheme={user.passwordStatus === "SET" ? "blue" : "orange"}
                        borderRadius="full"
                        px={2}
                        py={0.5}
                        fontSize="10px"
                      >
                        {user.passwordStatus === "SET" ? "Password" : "Setup"}
                      </Badge>
                    </HStack>
                    <Flex align="center" gap={1.5} justify={{ base: "flex-end", md: "flex-end" }} flexWrap="nowrap">
                      <Button size="xs" h="30px" px={3} borderRadius="full" variant="outline" borderColor={t.borderColor} flex={{ base: 1, md: "0 0 auto" }} onClick={() => onProfileDetails(user)}>
                        Profile
                      </Button>
                      <Button size="xs" h="30px" px={3} borderRadius="full" variant="outline" borderColor={t.borderColor} flex={{ base: 1, md: "0 0 auto" }} onClick={() => onView(user)}>
                        View
                      </Button>
                      {(canEdit && !restricted) || (onChangeManager && !restricted) || canToggleStatus || (canDelete && !restricted) ? (
                        <Menu placement="bottom-end" isLazy>
                          <MenuButton
                            as={IconButton}
                            aria-label="More employee actions"
                            icon={<FiMoreVertical />}
                            size="xs"
                            h="30px"
                            w="30px"
                            minW="30px"
                            borderRadius="full"
                            variant="outline"
                            borderColor={t.borderColor}
                            flexShrink={0}
                          />
                          <MenuList borderRadius="14px" borderColor={t.borderColor} fontSize="sm" minW="180px" zIndex={1400}>
                            {canEdit && !restricted ? (
                              <MenuItem icon={<FiEdit2 />} onClick={() => onEdit(user)}>
                                Edit employee
                              </MenuItem>
                            ) : null}
                            {onChangeManager && !restricted ? (
                              <MenuItem icon={<FiUserCheck />} onClick={() => onChangeManager(user)}>
                                Change manager
                              </MenuItem>
                            ) : null}
                            {canToggleStatus ? (
                              <MenuItem
                                icon={<FiShield />}
                                isDisabled={statusUpdatingId === user._id}
                                color={statusMeta.label !== "Inactive" ? "orange.500" : "green.500"}
                                onClick={() => onToggleStatus?.(user)}
                              >
                                {statusMeta.label !== "Inactive" ? "Deactivate" : "Activate"}
                              </MenuItem>
                            ) : null}
                            {canDelete && !restricted ? (
                              <>
                                <MenuDivider />
                                <MenuItem icon={<FiTrash2 />} color="red.500" onClick={() => onDelete?.(user)}>
                                  Delete employee
                                </MenuItem>
                              </>
                            ) : null}
                          </MenuList>
                        </Menu>
                      ) : null}
                    </Flex>
                  </Flex>
                </Flex>
              );
            })}
          </VStack>

          {/* Integrated Pagination Footer */}
          <Flex
            px={{ base: 4, md: 5 }}
            py={3}
            borderTopWidth="1px"
            borderColor={t.subtleBorderColor}
            justify="space-between"
            align="center"
            gap={3}
            wrap="wrap"
          >
            <Text fontSize="xs" color={t.mutedColor} fontWeight="600">
              Page {page} of {totalPages} • {totalCount} total
            </Text>
            <HStack spacing={2}>
              <Button
                size="xs"
                h="30px"
                px={3}
                variant="outline"
                borderColor={t.borderColor}
                borderRadius="full"
                leftIcon={<FiChevronLeft />}
                isDisabled={page <= 1}
                onClick={() => setPage(Math.max(1, page - 1))}
              >
                Prev
              </Button>
              <Button
                size="xs"
                h="30px"
                px={3}
                variant="outline"
                borderColor={t.borderColor}
                borderRadius="full"
                rightIcon={<FiChevronRight />}
                isDisabled={page >= totalPages}
                onClick={() => setPage(Math.min(totalPages, page + 1))}
              >
                Next
              </Button>
            </HStack>
          </Flex>
        </>
      )}
    </Box>
  );
});

export default UsersTable;
