"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  useBreakpointValue,
  useColorModeValue,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { FiEdit2, FiPlus, FiRefreshCw, FiSearch, FiTrash2 } from "react-icons/fi";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import useDebounce from "../../../../component/config/component/customHooks/useDebounce";
import CustomTable from "../../../../component/config/component/CustomTable/CustomTable";
import { formatDate } from "../../../../component/config/utils/dateUtils";
import { tablePageLimit } from "../../../../component/config/utils/variable";
import stores from "../../../../store/stores";

const getUserStatusMeta = (user: any) => {
  const normalizedStatus = String(user?.status || "").trim().toUpperCase();
  if (normalizedStatus === "INACTIVE" || user?.is_enabled === false || user?.isEnabled === false) {
    return { label: "Inactive", colorScheme: "red" };
  }

  if (
    normalizedStatus === "ACTIVE" ||
    (!normalizedStatus && (user?.is_enabled === true || user?.isEnabled === true))
  ) {
    return { label: "Active", colorScheme: "green" };
  }

  return { label: "Pending", colorScheme: "orange" };
};

const UserTable = observer(({
  companyId,
  companyName,
  onAdd,
  onEdit,
  onDelete,
  showAddButton = true,
  filterRole = "admin",
  filterType = "admin",
  title = "Organization Members",
}: any) => {
  const {
    userStore: { getAllUsers, user },
    auth: { openNotification },
  } = stores;

  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 600);

  const applyGetAllAdmins = useCallback(
    ({ page = 1, limit = tablePageLimit, reset = false }) => {
      if (!companyId) {
        return;
      }

      const query: any = {
        page,
        limit,
        company: companyId,
        includeInactive: true,
        role: filterRole,
        type: filterType,
      };

      if (debouncedSearchQuery?.trim()) {
        query.search = debouncedSearchQuery.trim();
      }

      if (reset) {
        query.page = 1;
        query.limit = tablePageLimit;
      }

      getAllUsers(query).catch((err) => {
        openNotification({
          type: "error",
          title: "Failed to fetch admins",
          message: err?.message,
        });
      });
    },
    [companyId, debouncedSearchQuery, getAllUsers, openNotification]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [companyId]);

  useEffect(() => {
    applyGetAllAdmins({ page: currentPage, limit: tablePageLimit });
  }, [currentPage, debouncedSearchQuery, applyGetAllAdmins]);

  const resetTableData = () => {
    setCurrentPage(1);
    setSearchQuery("");
    applyGetAllAdmins({ reset: true });
  };

  const isMobile = useBreakpointValue({ base: true, lg: false });
  const cardBg = useColorModeValue("#FFFFFF", "#111827");
  const subCardBg = useColorModeValue("#F8FAFC", "rgba(255,255,255,0.035)");
  const borderColor = useColorModeValue("#E2E8F0", "rgba(255,255,255,0.09)");
  const headingColor = useColorModeValue("#0F172A", "#F8FAFC");
  const mutedColor = useColorModeValue("#64748B", "#94A3B8");

  const getRoleMeta = (role?: string) => {
    let color = "blue";
    let label = "Admin";

    if (role === "departmenthead") {
      color = "purple";
      label = "Department Head";
    } else if (role === "user") {
      color = "green";
      label = "Employee";
    } else if (role?.includes("manager")) {
      color = "orange";
      label = role;
    }

    return { color, label };
  };

  const getDepartmentLabel = (dt: any) =>
    dt?.department?.departmentName ||
    (typeof dt?.department === "string" ? dt.department : "") ||
    "--";

  const columns = [
    {
      headerName: "Admin",
      key: "name",
      type: "component",
      metaData: {
        component: (dt: any) => (
          <HStack spacing={3} py={1.5} minW={0} maxW="280px">
            <Avatar
              size="sm"
              name={dt?.name || "Admin"}
              bgGradient="linear(to-br, blue.400, purple.500)"
              color="white"
              flexShrink={0}
            />
            <Box minW={0}>
              <HStack spacing={2} align="center">
                <Text
                  fontWeight="600"
                  fontSize="sm"
                  color={headingColor}
                  noOfLines={1}
                >
                  {dt?.name || "--"}
                </Text>
                {dt?.code ? (
                  <Badge
                    variant="subtle"
                    colorScheme="gray"
                    fontSize="10px"
                    borderRadius="md"
                    flexShrink={0}
                  >
                    #{dt.code}
                  </Badge>
                ) : null}
              </HStack>
              <Text fontSize="xs" color={mutedColor} noOfLines={1}>
                {dt?.username || "No email"}
              </Text>
            </Box>
          </HStack>
        ),
      },
    },
    {
      headerName: "Role",
      key: "role",
      type: "component",
      metaData: {
        component: (dt: any) => {
          const roleMeta = getRoleMeta(dt?.role);
          return (
            <Badge colorScheme={roleMeta.color} borderRadius="full" px={2.5} py={0.5}>
              {roleMeta.label}
            </Badge>
          );
        },
      },
    },
    {
      headerName: "Department",
      key: "department",
      type: "component",
      metaData: {
        component: (dt: any) => (
          <Text fontSize="sm" color={mutedColor} fontWeight="500" noOfLines={1} maxW="170px">
            {getDepartmentLabel(dt)}
          </Text>
        ),
      },
    },
    {
      headerName: "Status",
      key: "status",
      type: "component",
      metaData: {
        component: (dt: any) => {
          const statusMeta = getUserStatusMeta(dt);
          return (
            <Badge colorScheme={statusMeta.colorScheme} borderRadius="full" px={2.5} py={0.5}>
              {statusMeta.label}
            </Badge>
          );
        },
      },
    },
    {
      headerName: "Created",
      key: "createdAt",
      type: "component",
      metaData: {
        component: (dt: any) => (
          <Text fontSize="xs" color={mutedColor} fontWeight="500" py={2}>
            {formatDate(dt?.createdAt)}
          </Text>
        ),
      },
    },
    {
      headerName: "Actions",
      key: "table-actions",
      type: "table-actions",
      props: {
        row: { textAlign: "center" },
        column: { textAlign: "center" },
      },
    },
  ];

  const rows =
    user.data?.map((admin: any, index: number) => ({
      ...admin,
      sno: index + 1 + (currentPage - 1) * tablePageLimit,
    })) || [];

  if (isMobile) {
    const totalPages = user.totalPages || 1;

    return (
      <Stack spacing={3.5}>
        <Box
          bg={cardBg}
          borderWidth="1px"
          borderColor={borderColor}
          borderRadius="20px"
          p={4}
          boxShadow="sm"
        >
          <Flex justify="space-between" align="center" gap={2} mb={3} wrap="wrap">
            <Heading size="sm" color={headingColor} fontWeight="700">
              {title}
            </Heading>
            <HStack spacing={2}>
              <Button
                size="xs"
                variant="outline"
                borderRadius="full"
                leftIcon={<FiRefreshCw size={12} />}
                onClick={resetTableData}
              >
                Reset
              </Button>
              {showAddButton ? (
                <Button
                  size="xs"
                  colorScheme="blue"
                  borderRadius="full"
                  leftIcon={<FiPlus size={12} />}
                  onClick={() => onAdd()}
                >
                  Add
                </Button>
              ) : null}
            </HStack>
          </Flex>

          <InputGroup size="sm">
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color={mutedColor} />
            </InputLeftElement>
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email or code..."
              borderRadius="xl"
              bg={subCardBg}
              borderColor={borderColor}
            />
          </InputGroup>
        </Box>

        {user.loading ? (
          <Flex
            justify="center"
            align="center"
            gap={2}
            py={8}
            bg={cardBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
          >
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color={mutedColor}>
              Loading admins...
            </Text>
          </Flex>
        ) : rows.length === 0 ? (
          <Box
            bg={cardBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="2xl"
            p={5}
            textAlign="center"
          >
            <Text fontSize="sm" color={mutedColor}>
              No admins found for this company.
            </Text>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3.5}>
            {rows.map((dt: any) => {
              const roleMeta = getRoleMeta(dt?.role);
              const statusMeta = getUserStatusMeta(dt);
              return (
                <Box
                  key={dt._id || dt.username}
                  bg={cardBg}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="20px"
                  p={4}
                  boxShadow="sm"
                >
                  <Flex justify="space-between" align="flex-start" gap={3} mb={3}>
                    <HStack spacing={3} minW={0} flex="1">
                      <Avatar
                        size="sm"
                        name={dt?.name || "Admin"}
                        bgGradient="linear(to-br, blue.400, purple.500)"
                        color="white"
                        flexShrink={0}
                      />
                      <Box minW={0}>
                        <Text
                          fontWeight="700"
                          fontSize="sm"
                          color={headingColor}
                          noOfLines={1}
                        >
                          {dt?.name || "--"}
                        </Text>
                        <Text fontSize="xs" color={mutedColor} noOfLines={1}>
                          {dt?.username || "No email"}
                        </Text>
                      </Box>
                    </HStack>
                    <Badge
                      colorScheme={statusMeta.colorScheme}
                      borderRadius="full"
                      px={2.5}
                      py={0.5}
                      flexShrink={0}
                    >
                      {statusMeta.label}
                    </Badge>
                  </Flex>

                  <SimpleGrid
                    columns={2}
                    spacing={2.5}
                    p={3}
                    borderRadius="xl"
                    bg={subCardBg}
                    mb={3}
                  >
                    <Box minW={0}>
                      <Text fontSize="10px" textTransform="uppercase" color={mutedColor}>
                        Role
                      </Text>
                      <Badge colorScheme={roleMeta.color} mt={0.5} borderRadius="full">
                        {roleMeta.label}
                      </Badge>
                    </Box>
                    <Box minW={0}>
                      <Text fontSize="10px" textTransform="uppercase" color={mutedColor}>
                        Code
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color={headingColor} mt={0.5}>
                        {dt?.code || "--"}
                      </Text>
                    </Box>
                    <Box minW={0}>
                      <Text fontSize="10px" textTransform="uppercase" color={mutedColor}>
                        Department
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color={headingColor} noOfLines={1} mt={0.5}>
                        {getDepartmentLabel(dt)}
                      </Text>
                    </Box>
                    <Box minW={0}>
                      <Text fontSize="10px" textTransform="uppercase" color={mutedColor}>
                        Created
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color={headingColor} mt={0.5}>
                        {formatDate(dt?.createdAt)}
                      </Text>
                    </Box>
                  </SimpleGrid>

                  <SimpleGrid columns={2} gap={2}>
                    <Button
                      size="sm"
                      variant="outline"
                      colorScheme="blue"
                      borderRadius="xl"
                      leftIcon={<FiEdit2 size={13} />}
                      onClick={() => onEdit(dt)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      colorScheme="red"
                      borderRadius="xl"
                      leftIcon={<FiTrash2 size={13} />}
                      onClick={() => onDelete(dt)}
                    >
                      Delete
                    </Button>
                  </SimpleGrid>
                </Box>
              );
            })}
          </SimpleGrid>
        )}

        {totalPages > 1 ? (
          <Flex justify="space-between" align="center" pt={1}>
            <Button
              size="xs"
              variant="outline"
              borderRadius="full"
              isDisabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Text fontSize="xs" color={mutedColor} fontWeight="600">
              Page {currentPage} of {totalPages}
            </Text>
            <Button
              size="xs"
              variant="outline"
              borderRadius="full"
              isDisabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </Flex>
        ) : null}
      </Stack>
    );
  }

  return (
    <Box p={0}>
      <CustomTable
        title={title}
        data={rows}
        columns={columns}
        actions={{
          actionBtn: {
            addKey: {
              showAddButton,
              function: () => onAdd(),
            },
            editKey: {
              showEditButton: true,
              function: (entry: any) => onEdit(entry),
            },
            viewKey: {
              showViewButton: false,
              function: () => null,
            },
            deleteKey: {
              showDeleteButton: true,
              function: (entry: any) => onDelete(entry),
            },
          },
          search: {
            show: true,
            searchValue: searchQuery,
            onSearchChange: (e: any) => setSearchQuery(e.target.value),
          },
          resetData: {
            show: true,
            text: "Clear Filters",
            function: resetTableData,
          },
          pagination: {
            show: (user.totalPages || 1) > 1,
            onClick: (page: number) => setCurrentPage(page),
            currentPage,
            totalPages: user.totalPages || 1,
          },
        }}
        loading={user.loading}
      />
    </Box>
  );
});

export default UserTable;
