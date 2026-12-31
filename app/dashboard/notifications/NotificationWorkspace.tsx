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
  Card,
  CardBody,
  Checkbox,
  Collapse,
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
  FiArrowLeft,
  FiArrowRight,
  FiBell,
  FiChevronDown,
  FiChevronUp,
  FiEye,
  FiFilter,
  FiMail,
  FiMessageSquare,
  FiMove,
  FiRotateCcw,
  FiSearch,
  FiSend,
  FiShield,
  FiSliders,
  FiUsers,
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
import {
  V2PageHeader,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import MobileNotificationsScreen from "@/app/component/superadmin/mobile/MobileNotificationsScreen";
import { useIsSuperadminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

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

type MobileNotificationStep = "audience" | "compose" | "preview";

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
  const isMobileApp = useIsSuperadminMobile();
  const confirmDialog = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const t = useSuperadminV2Tokens();
  const surfaceBg = t.surfaceBg;
  const subtleBg = t.subtleSurfaceBg;
  const borderColor = t.borderColor;
  const inputBorderColor = useColorModeValue("#CBD5E1", "rgba(255,255,255,0.14)");
  const mutedText = t.mutedColor;
  const previewBg = useColorModeValue("#F1F5F9", "#0D1320");
  const cardTextColor = t.headingColor;
  const selectedUserBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.16)");
  const searchBg = t.surfaceBg;
  const searchBorderColor = t.borderColor;
  const chipBg = t.subtleSurfaceBg;
  const selectedTypeBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.16)");
  const selectedCustomTypeBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const dialogHeaderBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.14)");
  const dialogIconBg = useColorModeValue("blue.100", "rgba(59, 130, 246, 0.24)");
  const dialogFooterBg = useColorModeValue("gray.50", "gray.900");
  const scrollbarThumb = useColorModeValue("rgba(59,130,246,0.45)", "rgba(144,205,244,0.45)");
  const scrollbarTrack = useColorModeValue("rgba(226,232,240,0.75)", "rgba(45,55,72,0.7)");
  const mobileBarBg = t.headerGlassBg;
  const mobileSegmentBg = useColorModeValue("gray.100", "whiteAlpha.100");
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
  const [customizeLayout, setCustomizeLayout] = useState(false);
  const showDragHandles = isDesktopDragEnabled && customizeLayout;
  const [mobileStep, setMobileStep] = useState<MobileNotificationStep>("audience");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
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

  const activeExtraFiltersCount = useMemo(
    () => [filters.role, filters.department, filters.manager, filters.status].filter(Boolean).length,
    [filters.department, filters.manager, filters.role, filters.status]
  );

  const switchMobileStep = (nextStep: MobileNotificationStep) => {
    setMobileStep(nextStep);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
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

  if (isMobileApp) {
    return (
      <>
        <MobileNotificationsScreen
          companyOptions={companyOptions}
          selectedCompanyId={selectedCompanyId}
          setSelectedCompanyId={setSelectedCompanyId}
          selectedCompany={selectedCompany}
          platformBrandName={platformBrandName}
          filterOptions={filterOptions}
          filters={filters}
          updateFilter={updateFilter}
          resetFilters={() => setFilters(defaultFilters)}
          search={search}
          setSearch={setSearch}
          users={users}
          filteredUsers={filteredUsers}
          isLoadingUsers={isLoadingUsers}
          recipientMode={recipientMode}
          setRecipientMode={setRecipientMode}
          selectedUserIds={selectedUserIds}
          toggleUser={toggleUser}
          selectAllFiltered={selectAllFiltered}
          clearSelection={clearSelection}
          recipientCount={recipientCount}
          notificationType={notificationType}
          selectType={selectType}
          subject={subject}
          setSubject={setSubject}
          message={message}
          setMessage={setMessage}
          ctaText={ctaText}
          setCtaText={setCtaText}
          ctaUrl={ctaUrl}
          setCtaUrl={setCtaUrl}
          priority={priority}
          setPriority={setPriority}
          sampleUser={sampleUser}
          previewSubject={previewSubject}
          previewMessage={previewMessage}
          openConfirm={openConfirm}
        />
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
      </>
    );
  }

  const renderBlockBody = (blockId: NotificationBlockId) => {
    if (blockId === "filters") {
      const extraFilterControls = (
        <VStack spacing={3.5} align="stretch">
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
      );

      return (
        <CardBody p={{ base: 4, md: 5 }}>
          <HStack mb={4} justify="space-between">
            <HStack>
              <Icon as={FiFilter} color="blue.500" />
              <Heading size="sm">Filters</Heading>
              {!isDesktopDragEnabled && activeExtraFiltersCount > 0 ? (
                <Badge colorScheme="blue" borderRadius="full" fontSize="10px" px={2}>
                  {activeExtraFiltersCount} active
                </Badge>
              ) : null}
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

            {isDesktopDragEnabled ? (
              extraFilterControls
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="xl"
                  justifyContent="space-between"
                  px={3.5}
                  h="40px"
                  fontWeight="600"
                  borderColor={borderColor}
                  leftIcon={<FiSliders />}
                  rightIcon={showMobileFilters ? <FiChevronUp /> : <FiChevronDown />}
                  onClick={() => setShowMobileFilters((open) => !open)}
                >
                  <Flex flex="1" justify="space-between" align="center" gap={2}>
                    <Text fontSize="xs">
                      {showMobileFilters ? "Hide extra filters" : "More filters (Role, Dept, Status)"}
                    </Text>
                  </Flex>
                </Button>
                <Collapse in={showMobileFilters} animateOpacity>
                  <Box pt={1}>{extraFilterControls}</Box>
                </Collapse>
              </>
            )}
          </VStack>
        </CardBody>
      );
    }

    if (blockId === "summary") {
      const pct = filteredUsers.length > 0 ? Math.round((recipientCount / filteredUsers.length) * 100) : 0;
      return (
        <CardBody p={{ base: 4, md: 5 }}>
          <Flex justify="space-between" align="center" mb={3}>
            <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
              Audience Summary
            </Text>
            <Badge colorScheme="blue" variant="subtle" borderRadius="full" fontSize="10px" px={2}>
              {pct}% selected
            </Badge>
          </Flex>
          <Box w="full" h="6px" borderRadius="full" bg={subtleBg} overflow="hidden" mb={3.5}>
            <Box h="full" w={`${pct}%`} bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`} transition="width 0.3s ease" />
          </Box>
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
      );
    }

    if (blockId === "notificationType") {
      return (
        <CardBody p={{ base: 4, md: 5 }}>
          <Flex justify="space-between" mb={4} align="start" gap={3} flexWrap="wrap">
            <Box minW={0} flex="1">
              <Heading size="sm">Notification type</Heading>
              <Text fontSize={{ base: "xs", md: "sm" }} color={mutedText} mt={1}>
                Pick a starting template, then fine-tune the content in the composer.
              </Text>
            </Box>
            <Badge borderRadius="full" px={3} py={1} colorScheme="blue" variant="subtle" flexShrink={0}>
              {formatLabel(notificationType)}
            </Badge>
          </Flex>
          <SimpleGrid columns={{ base: 2, sm: 2 }} spacing={{ base: 2.5, md: 3 }}>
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
                  p={{ base: 3, md: 4 }}
                  transition="all 0.2s ease"
                  _hover={{ transform: "translateY(-1px)", shadow: "md" }}
                  onClick={() => selectType(type.value)}
                  w="full"
                  minW={0}
                >
                  <Flex
                    direction={{ base: "column", sm: "row" }}
                    align={{ base: "flex-start", sm: "center" }}
                    gap={{ base: 2, sm: 3 }}
                  >
                    <Flex
                      w={{ base: "32px", md: "36px" }}
                      h={{ base: "32px", md: "36px" }}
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
                    <Text fontWeight="800" fontSize={{ base: "xs", sm: "sm" }} noOfLines={2}>
                      {type.label}
                    </Text>
                  </Flex>
                </Box>
              );
            })}
          </SimpleGrid>
        </CardBody>
      );
    }

    if (blockId === "recipients") {
      return (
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
              <Button size={{ base: "xs", sm: "sm" }} h={{ base: "32px", sm: "auto" }} borderRadius="full" whiteSpace="nowrap" variant={recipientMode === "all" ? "solid" : "outline"} colorScheme="blue" onClick={() => setRecipientMode("all")}>
                All filtered
              </Button>
              <Button size={{ base: "xs", sm: "sm" }} h={{ base: "32px", sm: "auto" }} borderRadius="full" whiteSpace="nowrap" variant={recipientMode === "selected" ? "solid" : "outline"} colorScheme="teal" onClick={selectAllFiltered}>
                Select visible
              </Button>
              <Button size={{ base: "xs", sm: "sm" }} h={{ base: "32px", sm: "auto" }} borderRadius="full" whiteSpace="nowrap" variant="ghost" onClick={clearSelection}>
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
          ) : isDesktopDragEnabled ? (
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
          ) : (
            <Box
              data-mobile-recipients-box="true"
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="2xl"
              overflow="hidden"
              bg={surfaceBg}
              w="full"
            >
              <Flex
                px={3.5}
                py={2.5}
                bg={subtleBg}
                borderBottomWidth="1px"
                borderColor={borderColor}
                justify="space-between"
                align="center"
                gap={2}
              >
                <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>
                  Recipients List
                </Text>
                <Badge colorScheme="blue" variant="subtle" borderRadius="full" fontSize="10px" px={2.5}>
                  {recipientCount} / {filteredUsers.length}
                </Badge>
              </Flex>
              <VStack spacing={0} align="stretch" divider={<Divider borderColor={borderColor} />}>
                {filteredUsers.map((user) => {
                  const checked = recipientMode === "all" || selectedUserIds.includes(user._id);
                  const canTapRow = recipientMode === "selected";
                  return (
                    <Box
                      key={user._id}
                      px={3.5}
                      py={3.5}
                      bg={checked ? selectedUserBg : "transparent"}
                      transition="background 0.16s ease"
                      cursor={canTapRow ? "pointer" : "default"}
                      onClick={canTapRow ? () => toggleUser(user._id) : undefined}
                      minW={0}
                    >
                      <Flex align="center" justify="space-between" gap={2.5} minW={0}>
                        <HStack spacing={2.5} flex="1" minW={0}>
                          <Box onClick={(event) => event.stopPropagation()} flexShrink={0}>
                            <Checkbox
                              isChecked={checked}
                              isDisabled={recipientMode === "all"}
                              onChange={() => toggleUser(user._id)}
                            />
                          </Box>
                          <Avatar size="xs" name={user.name} flexShrink={0} />
                          <Text fontWeight="700" fontSize="sm" color={cardTextColor} noOfLines={1}>
                            {user.name}
                          </Text>
                        </HStack>
                        <Badge
                          colorScheme={user.status === "active" ? "green" : user.status === "pending" ? "yellow" : "gray"}
                          borderRadius="full"
                          fontSize="10px"
                          px={2}
                          py={0.5}
                          flexShrink={0}
                        >
                          {formatLabel(user.status)}
                        </Badge>
                      </Flex>
                      <Box pl="52px" mt={1} minW={0}>
                        <Text fontSize="xs" color={mutedText} wordBreak="break-word">
                          {user.username}
                        </Text>
                        {user.designation ? (
                          <Text fontSize="xs" color={mutedText} mt={0.5}>
                            {user.designation}
                          </Text>
                        ) : null}
                        <HStack spacing={1.5} mt={2} flexWrap="wrap">
                          <Tag size="sm" fontSize="11px">
                            {formatRoleLabel(user.role)}
                          </Tag>
                          {user.department ? (
                            <Tag size="sm" fontSize="11px" colorScheme="blue">
                              {user.department}
                            </Tag>
                          ) : null}
                        </HStack>
                      </Box>
                    </Box>
                  );
                })}
              </VStack>
            </Box>
          )}
        </CardBody>
      );
    }

    if (blockId === "composer") {
      return (
        <CardBody p={{ base: 3.5, md: 4 }}>
          <HStack justify="space-between" mb={2.5} gap={2} flexWrap="wrap">
            <HStack spacing={2} minW={0}>
              <Heading size="sm">Composer</Heading>
              <Badge
                bg={subtleBg}
                borderWidth="1px"
                borderColor={borderColor}
                color={cardTextColor}
                borderRadius="full"
                px={2.5}
                py={0.5}
                fontSize="10px"
                fontWeight="700"
                maxW="180px"
                noOfLines={1}
              >
                {selectedCompany?.company_name || "Choose a company"}
              </Badge>
            </HStack>
            <Badge colorScheme="blue" borderRadius="full" px={2.5} py={0.5} fontSize="11px" flexShrink={0}>
              {recipientCount} recipients
            </Badge>
          </HStack>
          <VStack spacing={2.5} align="stretch">
            <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={2.5}>
              <FormControl minW={0} gridColumn={{ sm: "span 2" }}>
                <FormLabel mb={1} fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Subject</FormLabel>
                <Input size="sm" h="34px" value={subject} onChange={(event) => setSubject(event.target.value)} borderRadius="lg" borderColor={inputBorderColor} />
              </FormControl>
              <FormControl minW={0}>
                <FormLabel mb={1} fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Priority</FormLabel>
                <AppSelect size="sm" h="34px" value={priority} onChange={(event) => setPriority(event.target.value)} borderRadius="lg" borderColor={inputBorderColor}>
                  <option>Normal</option>
                  <option>Important</option>
                  <option>Urgent</option>
                </AppSelect>
              </FormControl>
            </SimpleGrid>
            <FormControl minW={0}>
              <FormLabel mb={1} fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>Message</FormLabel>
              <Textarea size="sm" minH="88px" resize="vertical" value={message} onChange={(event) => setMessage(event.target.value)} borderRadius="lg" borderColor={inputBorderColor} />
              <HStack mt={1.5} spacing={1.5} flexWrap="wrap" align="center">
                <Text fontSize="10px" color={mutedText} fontWeight="600">
                  Insert:
                </Text>
                {[
                  { label: "Company Name", token: "{{company_name}}" },
                  { label: "Employee Name", token: "{{user_name}}" },
                  { label: "Department", token: "{{department}}" },
                ].map((item) => (
                  <Button
                    key={item.token}
                    size="xs"
                    h="22px"
                    px={2}
                    borderRadius="full"
                    variant="outline"
                    borderColor={borderColor}
                    bg={subtleBg}
                    fontSize="10px"
                    fontWeight="600"
                    onClick={() =>
                      setMessage((prev) =>
                        prev ? `${prev}${prev.endsWith(" ") || prev.endsWith("\n") ? "" : " "}${item.token}` : item.token
                      )
                    }
                  >
                    + {item.label}
                  </Button>
                ))}
              </HStack>
              <Text mt={1} fontSize="10px" color={mutedText}>
                Merge tags auto-fill live in the Email preview below and in sent emails.
              </Text>
            </FormControl>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={2.5}>
              <FormControl minW={0}>
                <FormLabel mb={1} fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>CTA Text</FormLabel>
                <Input size="sm" h="34px" value={ctaText} onChange={(event) => setCtaText(event.target.value)} placeholder="Open portal" borderRadius="lg" borderColor={inputBorderColor} />
              </FormControl>
              <FormControl minW={0}>
                <FormLabel mb={1} fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={mutedText}>CTA URL</FormLabel>
                <Input size="sm" h="34px" value={ctaUrl} onChange={(event) => setCtaUrl(event.target.value)} placeholder="https://example.com/dashboard" borderRadius="lg" borderColor={inputBorderColor} />
              </FormControl>
            </SimpleGrid>
          </VStack>
        </CardBody>
      );
    }

    return (
      <>
        <Flex id="notification-email-preview" px={4} py={2.5} bg={surfaceBg} borderBottomWidth="1px" borderColor={borderColor} justify="space-between" align="center" gap={2}>
          <HStack spacing={2}>
            <HStack spacing={1.5} display={{ base: "none", sm: "flex" }}>
              <Box w="8px" h="8px" borderRadius="full" bg="red.400" />
              <Box w="8px" h="8px" borderRadius="full" bg="yellow.400" />
              <Box w="8px" h="8px" borderRadius="full" bg="green.400" />
            </HStack>
            <Icon as={FiEye} color="teal.500" boxSize={3.5} />
            <Heading size="xs">Email preview</Heading>
          </HStack>
          <Badge variant="subtle" colorScheme="teal" borderRadius="full" fontSize="10px" px={2} py={0.5} fontWeight="700">
            Live Render
          </Badge>
        </Flex>
        <CardBody p={{ base: 3, md: 3.5 }}>
          <Box bg="white" color="gray.800" borderRadius="xl" borderWidth="1px" borderColor="gray.200" overflow="hidden" shadow="sm" minW={0}>
            <Box px={3.5} py={2.5} color="gray.800" bg="gray.50" borderBottom="1px solid" borderColor="gray.200">
              <HStack spacing={2.5} align="start" minW={0}>
                <Avatar size="xs" name={platformBrandName} bg="gray.200" color="gray.700" flexShrink={0} mt={0.5} />
                <Box minW={0} flex="1">
                  <Text fontSize="10px" textTransform="uppercase" letterSpacing="0.08em" fontWeight="800" color="gray.500">
                    {priority} notification · Sent by {platformBrandName}
                  </Text>
                  <Text fontWeight="800" fontSize="sm" lineHeight="1.25" wordBreak="break-word">
                    {previewSubject || "Email subject"}
                  </Text>
                </Box>
              </HStack>
            </Box>
            <Box px={3.5} py={2.5}>
              <Text mb={1.5} fontSize="xs" fontWeight="600">Hi {sampleUser?.name || "Example Employee"},</Text>
              <Text whiteSpace="pre-wrap" wordBreak="break-word" color="gray.700" fontSize="xs" lineHeight="1.55">
                {previewMessage || "Your message preview will appear here."}
              </Text>
              {ctaText && ctaUrl ? (
                <Button mt={2.5} size="xs" borderRadius="full" colorScheme="blue">
                  {ctaText}
                </Button>
              ) : null}
              <Text mt={2.5} color="gray.600" fontSize="xs">
                Regards,{" "}
                <Text as="span" fontWeight="800">{selectedCompany?.company_name || "Company"} Team</Text>
              </Text>
            </Box>
          </Box>
          <Button mt={3} w="full" size="sm" h="36px" borderRadius="xl" colorScheme="blue" leftIcon={<FiSend />} onClick={openConfirm} isDisabled={isLoadingUsers || recipientCount < 1} fontWeight="700">
            Send notification
          </Button>
        </CardBody>
      </>
    );
  };

  const mobileStepBlocks: Record<MobileNotificationStep, NotificationBlockId[]> = {
    audience: ["filters", "summary", "recipients"],
    compose: ["notificationType", "composer"],
    preview: ["preview"],
  };

  const mobileTabs: Array<{ id: MobileNotificationStep; label: string; icon: any; badge?: string | number }> = [
    { id: "audience", label: "Audience", icon: FiUsers, badge: recipientCount },
    { id: "compose", label: "Compose", icon: FiMessageSquare },
    { id: "preview", label: "Preview", icon: FiEye },
  ];

  return (
    <VStack spacing={{ base: 3, xl: 3.5 }} align="stretch" w="full" minW={0} pb={{ base: "86px", xl: 0 }}>
      <V2PageHeader
        eyebrow="Communications"
        titlePrefix="Company"
        titleHighlight="Notifications"
        subtitle="Send targeted company email updates with live recipient filtering and preview."
        icon={FiMail}
        actions={
          <HStack spacing={2} flexWrap="wrap">
            <Badge
              px={3}
              py={1}
              fontSize="11px"
              fontWeight="700"
              borderRadius="full"
              bg={t.pillBg}
              color={t.pillColor}
            >
              {recipientCount} / {users.length} recipients
            </Badge>
            <Badge
              px={3}
              py={1}
              fontSize="11px"
              fontWeight="700"
              borderRadius="full"
              bg={chipBg}
              borderWidth="1px"
              borderColor={borderColor}
              color={cardTextColor}
              maxW={{ base: "180px", md: "220px" }}
              noOfLines={1}
            >
              {selectedCompany?.company_name || "No company selected"}
            </Badge>
            {isDesktopDragEnabled && (
              <Button
                size="xs"
                h="30px"
                px={3}
                variant={customizeLayout ? "solid" : "outline"}
                colorScheme={customizeLayout ? "blue" : "gray"}
                borderRadius="full"
                leftIcon={<FiMove />}
                onClick={() => setCustomizeLayout((prev) => !prev)}
              >
                {customizeLayout ? "Done arranging" : "Customize layout"}
              </Button>
            )}
            {isDesktopDragEnabled && isCustomLayout && (
              <Button
                size="xs"
                h="30px"
                variant="outline"
                colorScheme="blue"
                borderRadius="full"
                leftIcon={<FiRotateCcw />}
                onClick={resetBlockLayout}
              >
                Reset layout
              </Button>
            )}
            <Button
              size="sm"
              h="34px"
              px={3.5}
              variant="outline"
              colorScheme="teal"
              borderRadius="full"
              leftIcon={<FiEye />}
              onClick={() => {
                if (typeof document !== "undefined") {
                  const el = document.getElementById("notification-email-preview");
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              }}
              fontWeight="700"
            >
              Preview email
            </Button>
            <Button
              size="sm"
              h="34px"
              px={4}
              colorScheme="blue"
              borderRadius="full"
              leftIcon={<FiSend />}
              onClick={openConfirm}
              isDisabled={isLoadingUsers || recipientCount < 1}
              fontWeight="700"
            >
              Send notification
            </Button>
          </HStack>
        }
      />

      {isDesktopDragEnabled ? (
        <Grid
          templateColumns={{
            base: "minmax(0, 1fr)",
            xl: "minmax(290px, 0.95fr) minmax(350px, 1.4fr) minmax(340px, 1.15fr)",
          }}
          gap={3.5}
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
                spacing={3.5}
                align="stretch"
                position={shouldStickColumn ? { xl: "sticky" } : "static"}
                top={shouldStickColumn ? { xl: "78px" } : undefined}
                minW={0}
                w="full"
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  handleDragOverColumn(columnId);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const droppedId = event.dataTransfer.getData("text/plain") || undefined;
                  handleDropOnColumn(columnId, droppedId);
                }}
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
                      isDesktop={showDragHandles}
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
                      {renderBlockBody(blockId)}
                    </DraggableBlock>
                  );
                })}

                <ColumnDropZone
                  columnId={columnId}
                  isDesktop={showDragHandles}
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
      ) : (
        <>
          <Box
            p={1.5}
            borderRadius="2xl"
            bg={surfaceBg}
            borderWidth="1px"
            borderColor={borderColor}
            shadow="xs"
            w="full"
          >
            <SimpleGrid columns={3} spacing={1.5}>
              {mobileTabs.map((tab, index) => {
                const isActive = mobileStep === tab.id;
                return (
                  <Box
                    as="button"
                    key={tab.id}
                    type="button"
                    py={2.5}
                    px={2}
                    borderRadius="xl"
                    bg={isActive ? "blue.500" : "transparent"}
                    color={isActive ? "white" : mutedText}
                    shadow={isActive ? "md" : "none"}
                    _hover={{ bg: isActive ? "blue.500" : subtleBg }}
                    transition="all 0.2s ease"
                    onClick={() => switchMobileStep(tab.id)}
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    gap={1}
                    minW={0}
                  >
                    <HStack spacing={1.5} align="center" justify="center">
                      <Icon as={tab.icon} boxSize={3.5} />
                      <Text
                        fontSize="10px"
                        fontWeight="700"
                        opacity={isActive ? 0.9 : 0.65}
                      >
                        0{index + 1}
                      </Text>
                      {tab.badge !== undefined ? (
                        <Badge
                          borderRadius="full"
                          fontSize="10px"
                          px={1.5}
                          py={0}
                          lineHeight="1.35"
                          bg={isActive ? "whiteAlpha.300" : mobileSegmentBg}
                          color={isActive ? "white" : cardTextColor}
                          fontWeight="700"
                        >
                          {tab.badge}
                        </Badge>
                      ) : null}
                    </HStack>
                    <Text
                      fontSize="xs"
                      fontWeight={isActive ? "700" : "600"}
                      lineHeight="1.2"
                      noOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </Box>
                );
              })}
            </SimpleGrid>
          </Box>

          <VStack spacing={3.5} align="stretch" w="full" minW={0}>
            {mobileStepBlocks[mobileStep].map((blockId) => (
              <Card
                key={blockId}
                data-mobile-block={blockId}
                bg={blockId === "preview" ? previewBg : surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="2xl"
                shadow="sm"
                overflow={blockId === "preview" ? "hidden" : undefined}
                minW={0}
                w="full"
              >
                {renderBlockBody(blockId)}
              </Card>
            ))}
          </VStack>

          <Box
            position="fixed"
            bottom={0}
            left={0}
            right={0}
            zIndex={850}
            bg={mobileBarBg}
            backdropFilter="blur(12px)"
            borderTopWidth="1px"
            borderColor={borderColor}
            boxShadow="0 -8px 24px rgba(15, 23, 42, 0.08)"
            px={3.5}
            pt={2.5}
            pb="max(env(safe-area-inset-bottom, 0px), 10px)"
          >
            <Flex align="center" justify="space-between" gap={2.5} maxW="640px" mx="auto">
              <Box minW={0} flex="1">
                <Text fontSize="xs" fontWeight="800" color={cardTextColor} noOfLines={1}>
                  {recipientCount} {recipientCount === 1 ? "recipient" : "recipients"}
                </Text>
                <Text fontSize="11px" color={mutedText} noOfLines={1}>
                  {selectedCompany?.company_name || "Select company"} ·{" "}
                  {mobileStep === "audience" ? "Step 1 of 3" : mobileStep === "compose" ? "Step 2 of 3" : "Step 3 of 3"}
                </Text>
              </Box>
              <HStack spacing={2} flexShrink={0}>
                {mobileStep !== "audience" && (
                  <Button
                    size="sm"
                    h="38px"
                    borderRadius="xl"
                    variant="outline"
                    leftIcon={<FiArrowLeft />}
                    onClick={() => switchMobileStep(mobileStep === "preview" ? "compose" : "audience")}
                  >
                    Back
                  </Button>
                )}
                {mobileStep === "audience" && (
                  <Button
                    size="sm"
                    h="38px"
                    px={4}
                    borderRadius="xl"
                    colorScheme="blue"
                    rightIcon={<FiArrowRight />}
                    onClick={() => switchMobileStep("compose")}
                  >
                    Compose
                  </Button>
                )}
                {mobileStep === "compose" && (
                  <Button
                    size="sm"
                    h="38px"
                    px={4}
                    borderRadius="xl"
                    colorScheme="blue"
                    rightIcon={<FiArrowRight />}
                    onClick={() => switchMobileStep("preview")}
                  >
                    Preview
                  </Button>
                )}
                {mobileStep === "preview" && (
                  <Button
                    size="sm"
                    h="38px"
                    px={4}
                    borderRadius="xl"
                    colorScheme="blue"
                    leftIcon={<FiSend />}
                    onClick={openConfirm}
                    isDisabled={isLoadingUsers || recipientCount < 1}
                  >
                    Send ({recipientCount})
                  </Button>
                )}
              </HStack>
            </Flex>
          </Box>
        </>
      )}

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
