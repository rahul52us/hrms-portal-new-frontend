"use client";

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
  CardBody,
  Checkbox,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Spinner,
  Tag,
  Text,
  Textarea,
  useBreakpointValue,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiBell,
  FiEye,
  FiFilter,
  FiMail,
  FiMessageSquare,
  FiMove,
  FiRotateCcw,
  FiSearch,
  FiSend,
  FiShield,
} from "react-icons/fi";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import {
  areLayoutsEqual,
  BlockLayoutMap,
  COLUMN_IDS,
  ColumnDropZone,
  ColumnId,
  DraggableBlock,
  DropPosition,
  moveBlockInLayout,
  normalizeSavedLayout,
} from "@/app/component/common/DraggableLayout/DraggableBlock";
import { getApiErrorMessage } from "../../config/utils/apiError";
import { formatRoleLabel } from "../../config/utils/roleAccess";
import stores from "../../store/stores";

type NotificationType = "announcement" | "custom";

type RecipientMode = "selected" | "all";

type NotificationUser = {
  _id: string;
  name: string;
  username: string;
  code?: string;
  role: string;
  department?: string;
  designation?: string;
  status: "active" | "inactive" | "pending" | string;
  reportingManager?: { _id?: string; username?: string; name?: string } | null;
};

const notificationTypes: Array<{
  value: NotificationType; label: string; subject: string; message: string; icon: any; tone: string;
}> = [
  { value: "announcement", label: "Announcement", subject: "Important announcement",
    message: "We have an important update for {{company_name}}. Please review the details and contact HR if you need support.", icon: FiBell, tone: "blue" },
  { value: "custom", label: "Custom message", subject: "Message from {{company_name}}",
    message: "Write your message here for {{user_name}}.", icon: FiMessageSquare, tone: "gray" },
];

const defaultFilters = { role: "", department: "", manager: "", status: "" };

type NotificationBlockId =
  | "filters"
  | "summary"
  | "notificationType"
  | "recipients"
  | "composer"
  | "preview";

const NOTIFICATION_LAYOUT_STORAGE_KEY = "notification_workspace_layout_v1";

const DEFAULT_BLOCK_LAYOUT: BlockLayoutMap<NotificationBlockId> = {
  left: ["filters", "summary"],
  center: ["notificationType", "recipients"],
  right: ["composer", "preview"],
};

function normalize(value: unknown) {
  return String(value || "").trim().toLowerCase();
}

function formatLabel(value: string) {
  return String(value || "all")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function renderPreviewText(template: string, user: NotificationUser | null, company: any) {
  return String(template || "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const values: Record<string, string> = {
      user_name: user?.name || "Example Employee",
      company_name: company?.company_name || "Company",
      department: user?.department || "",
      designation: user?.designation || "",
      employee_code: user?.code || "",
    };
    return values[key] || "";
  });
}

const NotificationWorkspace = observer(({
  initialCompany = null,
  currentUser = stores.auth.user,
}: {
  initialCompany?: any;
  currentUser?: any;
}) => {
  const toast = useToast();
  const confirmDialog = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const surfaceBg = useColorModeValue("white", "gray.800");
  const subtleBg = useColorModeValue("gray.50", "gray.900");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const inputBorderColor = useColorModeValue("gray.300", "gray.600");
  const mutedText = useColorModeValue("gray.500", "gray.400");
  const previewBg = useColorModeValue("gray.100", "gray.900");
  const cardTextColor = useColorModeValue("gray.800", "gray.100");
  const selectedUserBg = useColorModeValue("blue.50", "blue.900");
  const heroBg = useColorModeValue(
    "linear-gradient(135deg, rgba(235,248,255,0.98) 0%, rgba(255,255,255,0.98) 45%, rgba(230,255,250,0.96) 100%)",
    "linear-gradient(135deg, rgba(26,32,44,0.96) 0%, rgba(17,24,39,0.98) 55%, rgba(22,78,99,0.85) 100%)"
  );
  const searchBg = useColorModeValue("white", "whiteAlpha.100");
  const searchBorderColor = useColorModeValue("blue.100", "whiteAlpha.200");
  const chipBg = useColorModeValue("whiteAlpha.800", "whiteAlpha.100");
  const heroIconBg = useColorModeValue("whiteAlpha.900", "whiteAlpha.200");
  const selectedTypeBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.16)");
  const selectedCustomTypeBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const dialogHeaderBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.14)");
  const dialogIconBg = useColorModeValue("blue.100", "rgba(59, 130, 246, 0.24)");
  const dialogFooterBg = useColorModeValue("gray.50", "gray.900");
  const scrollbarThumb = useColorModeValue("rgba(59,130,246,0.45)", "rgba(144,205,244,0.45)");
  const scrollbarTrack = useColorModeValue("rgba(226,232,240,0.75)", "rgba(45,55,72,0.7)");
  const heroBorderColor = useColorModeValue("blue.100", "whiteAlpha.200");
  const { companyStore, userStore } = stores;
  const managedCompanies = useMemo(
    () => companyStore.companies?.data || [],
    [companyStore.companies?.data]
  );
  const companyOptions = useMemo(
    () => managedCompanies.length ? managedCompanies : initialCompany ? [initialCompany] : [],
    [initialCompany, managedCompanies]
  );
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompany?._id || "");
  const selectedCompany = companyOptions.find((entry: any) => entry?._id === selectedCompanyId) || initialCompany;
  const platformBrandName = currentUser?.companyDetails?.company_name || currentUser?.company?.company_name || "HRMS Team";

  const [users, setUsers] = useState<NotificationUser[]>([]);
  const [filterOptions, setFilterOptions] = useState<any>({ roles: [], departments: [], managers: [] });
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [search, setSearch] = useState("");
  const [recipientMode, setRecipientMode] = useState<RecipientMode>("selected");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [notificationType, setNotificationType] = useState<NotificationType>("announcement");
  const [subject, setSubject] = useState(notificationTypes[0].subject);
  const [message, setMessage] = useState(notificationTypes[0].message);
  const [ctaText, setCtaText] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [priority, setPriority] = useState("Normal");
  const isDesktopDragEnabled = useBreakpointValue({ base: false, xl: true }) ?? false;
  const [blockLayout, setBlockLayout] = useState<BlockLayoutMap<NotificationBlockId>>(
    DEFAULT_BLOCK_LAYOUT
  );
  const [draggingBlockId, setDraggingBlockId] = useState<NotificationBlockId | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    columnId: ColumnId;
    blockId?: NotificationBlockId;
    position?: DropPosition;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(NOTIFICATION_LAYOUT_STORAGE_KEY);
      if (saved) {
        setBlockLayout(normalizeSavedLayout(JSON.parse(saved), DEFAULT_BLOCK_LAYOUT));
      }
    } catch {
      setBlockLayout(DEFAULT_BLOCK_LAYOUT);
    }
  }, []);

  const persistBlockLayout = (nextLayout: BlockLayoutMap<NotificationBlockId>) => {
    setBlockLayout(nextLayout);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(NOTIFICATION_LAYOUT_STORAGE_KEY, JSON.stringify(nextLayout));
    }
  };

  const resetBlockLayout = () => {
    setBlockLayout(DEFAULT_BLOCK_LAYOUT);
    setDraggingBlockId(null);
    setDropTarget(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(NOTIFICATION_LAYOUT_STORAGE_KEY);
    }
  };

  const isCustomLayout = useMemo(
    () => !areLayoutsEqual(blockLayout, DEFAULT_BLOCK_LAYOUT),
    [blockLayout]
  );

  const effectiveLayout = isDesktopDragEnabled ? blockLayout : DEFAULT_BLOCK_LAYOUT;

  const handleDragStartBlock = (blockId: NotificationBlockId) => {
    setDraggingBlockId(blockId);
  };

  const handleDragOverBlock = (
    targetBlockId: NotificationBlockId,
    columnId: ColumnId,
    position: DropPosition
  ) => {
    if (!draggingBlockId || draggingBlockId === targetBlockId) {
      setDropTarget(null);
      return;
    }
    setDropTarget((prev) =>
      prev?.columnId === columnId &&
      prev?.blockId === targetBlockId &&
      prev?.position === position
        ? prev
        : { columnId, blockId: targetBlockId, position }
    );
  };

  const handleDragLeaveBlock = (targetBlockId: NotificationBlockId) => {
    setDropTarget((prev) => (prev?.blockId === targetBlockId ? null : prev));
  };

  const handleDropOnBlock = (
    targetBlockId: NotificationBlockId,
    columnId: ColumnId,
    position: DropPosition,
    droppedId?: NotificationBlockId
  ) => {
    const sourceId = droppedId || draggingBlockId;
    if (!sourceId) return;
    const next = moveBlockInLayout(
      blockLayout,
      sourceId,
      columnId,
      targetBlockId,
      position
    );
    persistBlockLayout(next);
    setDraggingBlockId(null);
    setDropTarget(null);
  };

  const handleDragOverColumn = (columnId: ColumnId) => {
    if (!draggingBlockId) return;
    setDropTarget((prev) =>
      prev?.columnId === columnId && !prev?.blockId ? prev : { columnId }
    );
  };

  const handleDragLeaveColumn = (columnId: ColumnId) => {
    setDropTarget((prev) =>
      prev?.columnId === columnId && !prev?.blockId ? null : prev
    );
  };

  const handleDropOnColumn = (columnId: ColumnId, droppedId?: string) => {
    const sourceId = (droppedId as NotificationBlockId | undefined) || draggingBlockId;
    if (!sourceId) return;
    const next = moveBlockInLayout(blockLayout, sourceId, columnId);
    persistBlockLayout(next);
    setDraggingBlockId(null);
    setDropTarget(null);
  };

  const handleDragEndBlock = () => {
    setDraggingBlockId(null);
    setDropTarget(null);
  };

  const isSuperAdmin = normalize(currentUser?.role) === "superadmin";

  useEffect(() => {
    if (isSuperAdmin && managedCompanies.length === 0) {
      companyStore.getManagedCompanies().catch(() => undefined);
    }
  }, [companyStore, isSuperAdmin, managedCompanies.length]);

  useEffect(() => {
    if (!selectedCompanyId && companyOptions[0]?._id) {
      setSelectedCompanyId(companyOptions[0]._id);
    }
  }, [companyOptions, selectedCompanyId]);

  useEffect(() => {
    if (!isSuperAdmin || !selectedCompanyId) {
      return;
    }

    let isCurrent = true;
    setIsLoadingUsers(true);
    userStore
      .fetchNotificationUsers(selectedCompanyId)
      .then((response: any) => {
        if (!isCurrent) {
          return;
        }
        setUsers(response?.data?.users || []);
        setFilterOptions(response?.data?.filters || { roles: [], departments: [], managers: [] });
        setSelectedUserIds([]);
      })
      .catch((err: any) => {
        if (!isCurrent) {
          return;
        }
        toast({
          title: "Unable to load users",
          description: getApiErrorMessage(err),
          status: "error",
          position: "top-right",
          isClosable: true,
        });
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingUsers(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [isSuperAdmin, selectedCompanyId, toast, userStore]);

  const filteredUsers = useMemo(() => {
    const searchText = normalize(search);
    return users.filter((user) => {
      const matchesSearch =
        !searchText ||
        normalize(user.name).includes(searchText) ||
        normalize(user.username).includes(searchText) ||
        normalize(user.role).includes(searchText) ||
        normalize(user.department).includes(searchText);

      if (!matchesSearch) return false;
      if (filters.role && normalize(user.role) !== normalize(filters.role)) return false;
      if (filters.department && normalize(user.department) !== normalize(filters.department)) return false;
      if (filters.status && normalize(user.status) !== normalize(filters.status)) return false;
      if (filters.manager) {
        const managerMatch =
          normalize(user.reportingManager?.username) === normalize(filters.manager) ||
          normalize(user.reportingManager?.name) === normalize(filters.manager);
        if (!managerMatch) return false;
      }

      return true;
    });
  }, [filters, search, users]);

  const selectedUsers = useMemo(
    () => users.filter((user) => selectedUserIds.includes(user._id)),
    [selectedUserIds, users]
  );
  const recipientCount = recipientMode === "all" ? filteredUsers.length : selectedUsers.length;
  const sampleUser = selectedUsers[0] || filteredUsers[0] || null;
  const previewSubject = renderPreviewText(subject, sampleUser, selectedCompany);
  const previewMessage = renderPreviewText(message, sampleUser, selectedCompany);


  const updateFilter = (key: string, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const selectType = (type: NotificationType) => {
    const option = notificationTypes.find((entry) => entry.value === type);
    if (!option) return;
    setNotificationType(type);
    setSubject(option.subject);
    setMessage(option.message);
  };

  const toggleUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const selectAllFiltered = () => {
    setRecipientMode("selected");
    setSelectedUserIds(filteredUsers.map((user) => user._id));
  };

  const clearSelection = () => {
    setSelectedUserIds([]);
    setRecipientMode("selected");
  };

  const validateBeforeSend = () => {
    if (!selectedCompanyId) return "Select a company first.";
    if (recipientCount < 1) return "Select at least one recipient.";
    if (!subject.trim()) return "Subject is required.";
    if (!message.trim()) return "Message is required.";
    if (ctaUrl.trim() && !/^https?:\/\//i.test(ctaUrl.trim())) return "CTA URL must start with http:// or https://.";
    return "";
  };

  const openConfirm = () => {
    const error = validateBeforeSend();
    if (error) {
      toast({
        title: "Review notification",
        description: error,
        status: "warning",
        position: "top-right",
        isClosable: true,
      });
      return;
    }
    confirmDialog.onOpen();
  };

  const sendNotification = async () => {
    setIsSending(true);
    try {
      const payload = {
        companyId: selectedCompanyId,
        recipientMode,
        userIds: recipientMode === "selected" ? selectedUserIds : [],
        filters,
        notificationType,
        subject,
        message,
        ctaText,
        ctaUrl,
        priority,
      };
      const response = await userStore.sendCompanyNotification(payload);
      confirmDialog.onClose();
      toast({
        title: "Notification sent",
        description: `${response?.data?.sentCount ?? response?.sentCount ?? 0} sent, ${response?.data?.failedCount ?? response?.failedCount ?? 0} failed.`,
        status: "success",
        position: "top-right",
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Unable to send notification",
        description: getApiErrorMessage(err),
        status: "error",
        position: "top-right",
        isClosable: true,
      });
    } finally {
      setIsSending(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <Alert status="error" borderRadius="2xl">
        <AlertIcon />
        <Box>
          <AlertTitle>Unauthorized</AlertTitle>
          <AlertDescription>Only Super Admin users can send company notifications.</AlertDescription>
        </Box>
      </Alert>
    );
  }

  return (
    <VStack spacing={5} align="stretch" w="full" minW={0}>
      <Box
        borderRadius="2xl"
        p={{ base: 4, md: 6 }}
        color={cardTextColor}
        shadow="sm"
        overflow="hidden"
        position="relative"
        bg={heroBg}
        borderWidth="1px"
        borderColor={heroBorderColor}
      >
        <Flex align={{ base: "flex-start", lg: "center" }} justify="space-between" gap={4} flexWrap="wrap">
          <HStack spacing={{ base: 3, md: 4 }} minW={0}>
            <Flex
              w={{ base: "44px", md: "50px" }}
              h={{ base: "44px", md: "50px" }}
              borderRadius="2xl"
              bg={heroIconBg}
              color="blue.600"
              _dark={{ color: "blue.300" }}
              align="center"
              justify="center"
              boxShadow="0 12px 30px rgba(59, 130, 246, 0.14)"
              flexShrink={0}
            >
              <FiMail size={20} />
            </Flex>
            <Box minW={0}>
              <Heading fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" letterSpacing="tight">
                Notifications
              </Heading>
              <Text color={mutedText} fontSize={{ base: "xs", md: "sm" }} mt={1}>
                Send targeted company email updates with live recipient filtering and preview.
              </Text>
            </Box>
          </HStack>
          <HStack spacing={2} flexWrap="wrap">
            <Badge px={3} py={1.5} borderRadius="full" bg={chipBg} color={cardTextColor}>
              {users.length} users
            </Badge>
            <Badge px={3} py={1.5} borderRadius="full" bg={chipBg} color={cardTextColor}>
              {recipientCount} recipients
            </Badge>
            <Badge px={3} py={1.5} borderRadius="full" bg={chipBg} color={cardTextColor} maxW="220px" noOfLines={1}>
              {selectedCompany?.company_name || "No company selected"}
            </Badge>
            {isDesktopDragEnabled && (
              <Badge
                px={3}
                py={1.5}
                borderRadius="full"
                bg={chipBg}
                color={mutedText}
                display="inline-flex"
                alignItems="center"
                gap={1.5}
                fontWeight="700"
              >
                <Icon as={FiMove} boxSize={3} />
                <span>Drag blocks to rearrange</span>
              </Badge>
            )}
            {isDesktopDragEnabled && isCustomLayout && (
              <Button
                size="xs"
                variant="outline"
                colorScheme="blue"
                borderRadius="full"
                leftIcon={<FiRotateCcw />}
                onClick={resetBlockLayout}
              >
                Reset layout
              </Button>
            )}
          </HStack>
        </Flex>
      </Box>

      <Grid
        templateColumns={{
          base: "minmax(0, 1fr)",
          xl: "minmax(290px, 0.95fr) minmax(350px, 1.4fr) minmax(340px, 1.15fr)",
        }}
        gap={5}
        alignItems="start"
        w="full"
        minW={0}
      >
        {COLUMN_IDS.map((columnId) => {
          const columnBlocks = effectiveLayout[columnId];
          const shouldStickColumn =
            isDesktopDragEnabled &&
            columnId !== "center" &&
            columnBlocks.length > 0 &&
            columnBlocks.length <= 2 &&
            !columnBlocks.includes("recipients");

          return (
            <VStack
              key={columnId}
              spacing={4}
              align="stretch"
              position={shouldStickColumn ? { xl: "sticky" } : "static"}
              top={shouldStickColumn ? { xl: "78px" } : undefined}
              minW={0}
              w="full"
              onDragOver={
                isDesktopDragEnabled
                  ? (event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      handleDragOverColumn(columnId);
                    }
                  : undefined
              }
              onDrop={
                isDesktopDragEnabled
                  ? (event) => {
                      event.preventDefault();
                      const droppedId = event.dataTransfer.getData("text/plain") || undefined;
                      handleDropOnColumn(columnId, droppedId);
                    }
                  : undefined
              }
            >
              {columnBlocks.map((blockId) => {
                const activeDrop =
                  dropTarget?.columnId === columnId && dropTarget?.blockId === blockId
                    ? dropTarget.position || null
                    : null;

                return (
                  <DraggableBlock
                    key={blockId}
                    blockId={blockId}
                    columnId={columnId}
                    isDesktop={isDesktopDragEnabled}
                    isDragging={draggingBlockId === blockId}
                    dropIndicator={activeDrop}
                    cardBg={blockId === "preview" ? previewBg : surfaceBg}
                    overflow={blockId === "preview" ? "hidden" : undefined}
                    onDragStartBlock={handleDragStartBlock}
                    onDragOverBlock={handleDragOverBlock}
                    onDragLeaveBlock={handleDragLeaveBlock}
                    onDropOnBlock={handleDropOnBlock}
                    onDragEndBlock={handleDragEndBlock}
                  >
                    {blockId === "filters" && (
                      <CardBody p={{ base: 4, md: 5 }}>
                        <HStack mb={4} justify="space-between">
                          <HStack>
                            <Icon as={FiFilter} color="blue.500" />
                            <Heading size="sm">Filters</Heading>
                          </HStack>
                          <Button size="xs" variant="ghost" borderRadius="full" onClick={() => setFilters(defaultFilters)}>
                            Reset
                          </Button>
                        </HStack>
                        <VStack spacing={3.5} align="stretch">
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                              Company
                            </FormLabel>
                            <AppSelect
                              value={selectedCompanyId}
                              onChange={(event) => setSelectedCompanyId(event.target.value)}
                              bg={subtleBg}
                              color={cardTextColor}
                              borderColor={borderColor}
                              borderRadius="xl"
                              fontWeight="600"
                              h="40px"
                              fontSize="sm"
                              w="full"
                            >
                              <option value="" disabled>
                                {companyStore.companies?.loading ? "Loading companies..." : "Select a company"}
                              </option>
                              {companyOptions.map((entry: any) => (
                                <option key={entry._id} value={entry._id}>
                                  {entry.company_name || entry.name}
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                              Role
                            </FormLabel>
                            <AppSelect size="md" h="38px" fontSize="sm" borderRadius="xl" value={filters.role} onChange={(event) => updateFilter("role", event.target.value)}>
                              <option value="">All roles</option>
                              {(filterOptions.roles || []).map((role: string) => (
                                <option key={role} value={role}>
                                  {formatRoleLabel(role)}
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                              Department
                            </FormLabel>
                            <AppSelect size="md" h="38px" fontSize="sm" borderRadius="xl" value={filters.department} onChange={(event) => updateFilter("department", event.target.value)}>
                              <option value="">All departments</option>
                              {(filterOptions.departments || []).map((department: string) => (
                                <option key={department} value={department}>
                                  {department}
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                              Manager
                            </FormLabel>
                            <AppSelect size="md" h="38px" fontSize="sm" borderRadius="xl" value={filters.manager} onChange={(event) => updateFilter("manager", event.target.value)}>
                              <option value="">Any manager</option>
                              {(filterOptions.managers || []).map((manager: any) => (
                                <option key={manager.value} value={manager.value}>
                                  {manager.label}
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                              Account Status
                            </FormLabel>
                            <AppSelect size="md" h="38px" fontSize="sm" borderRadius="xl" value={filters.status} onChange={(event) => updateFilter("status", event.target.value)}>
                              <option value="">Any status</option>
                              <option value="active">Active</option>
                              <option value="pending">Pending</option>
                              <option value="inactive">Inactive</option>
                            </AppSelect>
                          </FormControl>
                        </VStack>
                      </CardBody>
                    )}

                    {blockId === "summary" && (
                      <CardBody p={{ base: 4, md: 5 }}>
                        <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText} mb={3}>
                          Audience Summary
                        </Text>
                        <SimpleGrid columns={2} spacing={2.5}>
                          <Box p={3} borderRadius="xl" bg={subtleBg} borderWidth="1px" borderColor={borderColor}>
                            <Text fontSize="11px" color={mutedText} fontWeight="600">Filtered</Text>
                            <Text fontSize="lg" fontWeight="800" color={cardTextColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                              {filteredUsers.length}
                            </Text>
                          </Box>
                          <Box p={3} borderRadius="xl" bg={subtleBg} borderWidth="1px" borderColor={borderColor}>
                            <Text fontSize="11px" color={mutedText} fontWeight="600">Recipients</Text>
                            <Text fontSize="lg" fontWeight="800" color="blue.500" sx={{ fontVariantNumeric: "tabular-nums" }}>
                              {recipientCount}
                            </Text>
                          </Box>
                        </SimpleGrid>
                      </CardBody>
                    )}

                    {blockId === "notificationType" && (
                      <CardBody p={{ base: 4, md: 5 }}>
                        <Flex justify="space-between" mb={4} align="start" gap={3} flexWrap="wrap">
                          <Box minW={0} flex="1">
                            <Heading size="sm">Notification type</Heading>
                            <Text fontSize="sm" color={mutedText} mt={1}>
                              Pick a starting template, then fine-tune the content in the composer.
                            </Text>
                          </Box>
                          <Badge borderRadius="full" px={3} py={1} colorScheme="blue" variant="subtle" flexShrink={0}>
                            {formatLabel(notificationType)}
                          </Badge>
                        </Flex>
                        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                          {notificationTypes.map((type) => {
                            const isSelected = notificationType === type.value;
                            return (
                              <Box
                                as="button"
                                type="button"
                                key={type.value}
                                textAlign="left"
                                borderWidth="1px"
                                borderColor={isSelected ? `${type.tone}.400` : borderColor}
                                bg={isSelected ? (type.tone === "blue" ? selectedTypeBg : selectedCustomTypeBg) : surfaceBg}
                                color={cardTextColor}
                                borderRadius="2xl"
                                p={4}
                                transition="all 0.2s ease"
                                _hover={{ transform: "translateY(-1px)", shadow: "md" }}
                                onClick={() => selectType(type.value)}
                                w="full"
                                minW={0}
                              >
                                <HStack spacing={3}>
                                  <Flex
                                    w="36px"
                                    h="36px"
                                    borderRadius="xl"
                                    bg={`${type.tone}.100`}
                                    color={`${type.tone}.600`}
                                    _dark={{ bg: "whiteAlpha.100", color: `${type.tone}.300` }}
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                  >
                                    <Icon as={type.icon} />
                                  </Flex>
                                  <Text fontWeight="800" fontSize="sm" noOfLines={1}>{type.label}</Text>
                                </HStack>
                              </Box>
                            );
                          })}
                        </SimpleGrid>
                      </CardBody>
                    )}

                    {blockId === "recipients" && (
                      <CardBody p={{ base: 4, md: 5 }}>
                        <Flex justify="space-between" gap={3} align={{ base: "stretch", md: "center" }} direction={{ base: "column", md: "row" }} mb={4} flexWrap="wrap">
                          <HStack
                            flex="1"
                            minW={{ base: "full", md: "180px" }}
                            bg={searchBg}
                            borderRadius="xl"
                            px={3}
                            h="40px"
                            borderWidth="1px"
                            borderColor={searchBorderColor}
                            boxShadow="sm"
                          >
                            <Icon as={FiSearch} color={mutedText} flexShrink={0} />
                            <Input
                              value={search}
                              onChange={(event) => setSearch(event.target.value)}
                              placeholder="Search name, email, role..."
                              border="0"
                              bg="transparent"
                              h="full"
                              fontSize="sm"
                              minW={0}
                              _focusVisible={{ boxShadow: "none" }}
                            />
                          </HStack>
                          <Flex gap={2} flexWrap="wrap" align="center" flexShrink={0}>
                            <Button size="sm" borderRadius="full" whiteSpace="nowrap" variant={recipientMode === "all" ? "solid" : "outline"} colorScheme="blue" onClick={() => setRecipientMode("all")}>
                              All filtered
                            </Button>
                            <Button size="sm" borderRadius="full" whiteSpace="nowrap" variant={recipientMode === "selected" ? "solid" : "outline"} colorScheme="teal" onClick={selectAllFiltered}>
                              Select visible
                            </Button>
                            <Button size="sm" borderRadius="full" whiteSpace="nowrap" variant="ghost" onClick={clearSelection}>
                              Clear
                            </Button>
                          </Flex>
                        </Flex>

                        {isLoadingUsers ? (
                          <Flex minH="220px" align="center" justify="center">
                            <Spinner color="blue.500" />
                          </Flex>
                        ) : filteredUsers.length === 0 ? (
                          <Alert status="info" borderRadius="xl">
                            <AlertIcon />
                            <AlertDescription>No users match the current filters.</AlertDescription>
                          </Alert>
                        ) : (
                          <VStack
                            spacing={3}
                            pt={2}
                            align="stretch"
                            maxH="530px"
                            overflowY="auto"
                            pr={{ base: 1, md: 2 }}
                            sx={{
                              scrollbarColor: `${scrollbarThumb} ${scrollbarTrack}`,
                              scrollbarWidth: "thin",
                              "&::-webkit-scrollbar": {
                                width: "8px",
                              },
                              "&::-webkit-scrollbar-track": {
                                background: scrollbarTrack,
                                borderRadius: "999px",
                              },
                              "&::-webkit-scrollbar-thumb": {
                                background: scrollbarThumb,
                                borderRadius: "999px",
                                border: "2px solid transparent",
                                backgroundClip: "padding-box",
                              },
                            }}
                          >
                            {filteredUsers.map((user) => {
                              const checked = recipientMode === "all" || selectedUserIds.includes(user._id);
                              return (
                                <Box
                                  key={user._id}
                                  borderWidth="1px"
                                  borderColor={checked ? "blue.300" : borderColor}
                                  bg={checked ? selectedUserBg : surfaceBg}
                                  borderRadius="2xl"
                                  p={{ base: 3.5, md: 4 }}
                                  transition="all 0.2s ease"
                                  _hover={{ borderColor: "blue.300", shadow: "sm" }}
                                  minW={0}
                                >
                                  <HStack align="flex-start" spacing={3} minW={0}>
                                    <Checkbox
                                      mt={1}
                                      isChecked={checked}
                                      isDisabled={recipientMode === "all"}
                                      onChange={() => toggleUser(user._id)}
                                      flexShrink={0}
                                    />
                                    <Avatar size="sm" name={user.name} flexShrink={0} />
                                    <Box flex="1" minW={0}>
                                      <Flex justify="space-between" gap={2} align="start" flexWrap="wrap">
                                        <Box minW={0} flex="1">
                                          <Text fontWeight="800" noOfLines={1}>{user.name}</Text>
                                          <Text fontSize="sm" color={mutedText} noOfLines={1}>{user.username}</Text>
                                          {user.designation ? (
                                            <Text fontSize="xs" color={mutedText} mt={0.5} noOfLines={1}>
                                              {user.designation}
                                            </Text>
                                          ) : null}
                                        </Box>
                                        <Badge
                                          colorScheme={user.status === "active" ? "green" : user.status === "pending" ? "yellow" : "gray"}
                                          borderRadius="full"
                                          flexShrink={0}
                                        >
                                          {formatLabel(user.status)}
                                        </Badge>
                                      </Flex>
                                      <HStack spacing={2} mt={2.5} flexWrap="wrap">
                                        <Tag size="sm">{formatRoleLabel(user.role)}</Tag>
                                        {user.department ? <Tag size="sm" colorScheme="blue">{user.department}</Tag> : null}
                                      </HStack>
                                    </Box>
                                  </HStack>
                                </Box>
                              );
                            })}
                          </VStack>
                        )}
                      </CardBody>
                    )}

                    {blockId === "composer" && (
                      <CardBody p={{ base: 4, md: 5 }}>
                        <HStack justify="space-between" mb={4} gap={2} flexWrap="wrap">
                          <Heading size="sm">Composer</Heading>
                          <Badge colorScheme="blue" borderRadius="full" px={3} py={1} flexShrink={0}>
                            {recipientCount} recipients
                          </Badge>
                        </HStack>
                        <Box borderWidth="1px" borderColor={borderColor} borderRadius="xl" p={3} bg={subtleBg} minW={0}>
                          <Text fontSize="xs" textTransform="uppercase" letterSpacing="0.08em" color={mutedText} fontWeight="700">
                            Target company
                          </Text>
                          <Text fontWeight="800" mt={0.5} noOfLines={1}>
                            {selectedCompany?.company_name || "Choose a company"}
                          </Text>
                        </Box>
                        <VStack mt={3} spacing={4} align="stretch">
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Subject</FormLabel>
                            <Input value={subject} onChange={(event) => setSubject(event.target.value)} borderRadius="xl" borderColor={inputBorderColor} />
                          </FormControl>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Message</FormLabel>
                            <Textarea minH="150px" resize="vertical" value={message} onChange={(event) => setMessage(event.target.value)} borderRadius="xl" borderColor={inputBorderColor} />
                          </FormControl>
                          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                            <FormControl minW={0}>
                              <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>CTA Text</FormLabel>
                              <Input value={ctaText} onChange={(event) => setCtaText(event.target.value)} placeholder="Open portal" borderRadius="xl" borderColor={inputBorderColor} />
                            </FormControl>
                            <FormControl minW={0}>
                              <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Priority</FormLabel>
                              <AppSelect value={priority} onChange={(event) => setPriority(event.target.value)} borderRadius="xl" borderColor={inputBorderColor}>
                                <option>Normal</option>
                                <option>Important</option>
                                <option>Urgent</option>
                              </AppSelect>
                            </FormControl>
                          </SimpleGrid>
                          <FormControl minW={0}>
                            <FormLabel fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>CTA URL</FormLabel>
                            <Input value={ctaUrl} onChange={(event) => setCtaUrl(event.target.value)} placeholder="https://example.com/dashboard" borderRadius="xl" borderColor={inputBorderColor} />
                          </FormControl>
                        </VStack>
                      </CardBody>
                    )}

                    {blockId === "preview" && (
                      <>
                        <Flex p={4} bg={surfaceBg} borderBottomWidth="1px" borderColor={borderColor} justify="space-between" align="center" gap={2}>
                          <HStack>
                            <Icon as={FiEye} color="teal.500" />
                            <Heading size="sm">Email preview</Heading>
                          </HStack>
                          <Badge variant="subtle" colorScheme="gray" borderRadius="full" fontSize="10px" px={2.5} py={0.5}>
                            Live Render
                          </Badge>
                        </Flex>
                        <CardBody p={{ base: 3.5, md: 5 }}>
                          <Box bg="white" color="gray.800" borderRadius="2xl" borderWidth="1px" borderColor="gray.200" overflow="hidden" shadow="md" minW={0}>
                            <Box p={{ base: 4, md: 5 }} color="gray.800" bg="gray.50" borderBottom="1px solid" borderColor="gray.200">
                              <HStack spacing={3} align="start" minW={0}>
                                <Avatar size="sm" name={platformBrandName} bg="gray.200" color="gray.700" flexShrink={0} />
                                <Box minW={0} flex="1">
                                  <Text fontSize="xs" textTransform="uppercase" letterSpacing="1px" fontWeight="800" color="gray.500">
                                    {priority} notification
                                  </Text>
                                  <Text fontWeight="900" fontSize={{ base: "md", md: "lg" }} lineHeight="1.25" wordBreak="break-word">
                                    {previewSubject || "Email subject"}
                                  </Text>
                                  <Text fontSize="xs" color="gray.500" mt={1}>Sent by {platformBrandName}</Text>
                                </Box>
                              </HStack>
                            </Box>
                            <Box p={{ base: 4, md: 5 }}>
                              <Text mb={3} fontSize="sm">Hi {sampleUser?.name || "Example Employee"},</Text>
                              <Text whiteSpace="pre-wrap" wordBreak="break-word" color="gray.700" fontSize="sm" lineHeight="1.7">
                                {previewMessage || "Your message preview will appear here."}
                              </Text>
                              {ctaText && ctaUrl ? (
                                <Button mt={5} size="sm" borderRadius="full" colorScheme="blue">
                                  {ctaText}
                                </Button>
                              ) : null}
                              <Text mt={6} color="gray.600" fontSize="sm">
                                Regards,<br />
                                <Text as="span" fontWeight="800">{selectedCompany?.company_name || "Company"} Team</Text>
                              </Text>
                            </Box>
                            <Box px={{ base: 4, md: 5 }} py={3} bg="gray.50" color="gray.500" fontSize="xs">
                              Sent by {platformBrandName} for {selectedCompany?.company_name || "this company"}.
                            </Box>
                          </Box>
                          <Button mt={5} w="full" size="lg" borderRadius="xl" colorScheme="blue" leftIcon={<FiSend />} onClick={openConfirm} isDisabled={isLoadingUsers || recipientCount < 1}>
                            Send notification
                          </Button>
                        </CardBody>
                      </>
                    )}
                  </DraggableBlock>
                );
              })}

              <ColumnDropZone
                columnId={columnId}
                isDesktop={isDesktopDragEnabled}
                isEmpty={columnBlocks.length === 0}
                isDragActive={Boolean(draggingBlockId)}
                isHovered={dropTarget?.columnId === columnId && !dropTarget?.blockId}
                onDragOverColumn={handleDragOverColumn}
                onDragLeaveColumn={handleDragLeaveColumn}
                onDropOnColumn={handleDropOnColumn}
              />
            </VStack>
          );
        })}
      </Grid>

      <AlertDialog
        isOpen={confirmDialog.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={confirmDialog.onClose}
        isCentered
      >
        <AlertDialogOverlay bg="blackAlpha.600" backdropFilter="blur(6px)" />
        <AlertDialogContent borderRadius="3xl" overflow="hidden" mx={4}>
          <Box px={6} py={5} bg={dialogHeaderBg} borderBottomWidth="1px" borderColor={borderColor}>
            <HStack>
              <Flex w="44px" h="44px" borderRadius="xl" bg={dialogIconBg} color="blue.500" align="center" justify="center" flexShrink={0}>
                <FiShield size={22} />
              </Flex>
              <Box>
                <AlertDialogHeader p={0}>Send notification?</AlertDialogHeader>
                <Text fontSize="sm" color={mutedText}>This email will be delivered to selected recipients.</Text>
              </Box>
            </HStack>
          </Box>
          <AlertDialogBody py={5} bg={surfaceBg}>
            <VStack align="stretch" spacing={2} fontSize="sm">
              <HStack justify="space-between"><Text color={mutedText}>Company</Text><Text fontWeight="800">{selectedCompany?.company_name}</Text></HStack>
              <HStack justify="space-between"><Text color={mutedText}>Type</Text><Text fontWeight="800">{formatLabel(notificationType)}</Text></HStack>
              <HStack justify="space-between"><Text color={mutedText}>Recipients</Text><Text fontWeight="800">{recipientCount}</Text></HStack>
              <HStack justify="space-between" align="start" gap={4}><Text color={mutedText}>Subject</Text><Text fontWeight="800" textAlign="right" wordBreak="break-word">{previewSubject}</Text></HStack>
            </VStack>
          </AlertDialogBody>
          <AlertDialogFooter bg={dialogFooterBg} borderTopWidth="1px" borderColor={borderColor}>
            <Button ref={cancelRef} variant="ghost" onClick={confirmDialog.onClose}>
              Cancel
            </Button>
            <Button ml={3} colorScheme="blue" leftIcon={<FiSend />} onClick={sendNotification} isLoading={isSending}>
              Confirm send
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </VStack>
  );
});

export default NotificationWorkspace;
