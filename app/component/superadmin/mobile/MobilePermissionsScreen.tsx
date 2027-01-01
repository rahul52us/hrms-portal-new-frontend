"use client";

import React, { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Collapse,
  Flex,
  Icon,
  Spinner,
  Switch,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import {
  FiCheck,
  FiChevronDown,
  FiChevronRight,
  FiChevronUp,
  FiShield,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import { hexToRgba } from "@/app/theme/theme";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSearchBar,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";
import { MOBILE_BAR_BOTTOM_OFFSET } from "./useSuperadminMobile";

interface MobilePermissionsScreenProps {
  canEditRoleDefaults: boolean;
  loading: boolean;
  saving: boolean;
  roles: any[];
  assignmentRoles: any[];
  roleLabels: Map<string, string>;
  selectedRole: string;
  setSelectedRole: (val: string) => void;
  roleDraft: Record<string, boolean>;
  onRoleToggle: (key: string, value: boolean) => void;
  onSaveRole: () => void;
  roleGroupedCatalog: Record<string, any[]>;
  assignmentUsers: any[];
  selectedAssignmentUserId: string;
  setSelectedAssignmentUserId: (val: string) => void;
  selectedAssignmentUser: any;
  assignmentRole: string;
  setAssignmentRole: (val: string) => void;
  assignmentSearch: string;
  setAssignmentSearch: (val: string) => void;
  onSearchAssignmentUsers: () => void;
  onSaveRoleAssignment: () => void;
  configurableUsers: any[];
  selectedUserId: string;
  setSelectedUserId: (val: string) => void;
  selectedUser: any;
  userGroupedCatalog: Record<string, any[]>;
  userDraft: Record<string, boolean | undefined>;
  userEffectiveDraft: Record<string, boolean>;
  onUserOverride: (key: string, val: string) => void;
  onSaveUserOverrides: () => void;
}

const MobilePermissionsScreen: React.FC<MobilePermissionsScreenProps> = ({
  canEditRoleDefaults,
  loading,
  saving,
  roles,
  assignmentRoles,
  roleLabels,
  selectedRole,
  setSelectedRole,
  roleDraft,
  onRoleToggle,
  onSaveRole,
  roleGroupedCatalog,
  assignmentUsers,
  selectedAssignmentUserId,
  setSelectedAssignmentUserId,
  selectedAssignmentUser,
  assignmentRole,
  setAssignmentRole,
  assignmentSearch,
  setAssignmentSearch,
  onSearchAssignmentUsers,
  onSaveRoleAssignment,
  configurableUsers,
  selectedUserId,
  setSelectedUserId,
  selectedUser,
  userGroupedCatalog,
  userDraft,
  userEffectiveDraft,
  onUserOverride,
  onSaveUserOverrides,
}) => {
  const t = useMobileAppTokens();
  const [tab, setTab] = useState<"defaults" | "roles" | "overrides">(
    canEditRoleDefaults ? "defaults" : "roles"
  );
  const [permSearch, setPermSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("all");
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [overrideUserSearch, setOverrideUserSearch] = useState("");

  const roleSheet = useDisclosure();
  const assignUserSheet = useDisclosure();
  const overrideUserSheet = useDisclosure();

  const categories = useMemo(() => Object.entries(roleGroupedCatalog), [roleGroupedCatalog]);
  const totalPerms = useMemo(
    () => categories.reduce((s, [, list]) => s + list.length, 0),
    [categories]
  );
  const enabledCount = useMemo(
    () => Object.values(roleDraft).filter(Boolean).length,
    [roleDraft]
  );
  const coveragePct = totalPerms > 0 ? Math.round((enabledCount / totalPerms) * 100) : 0;

  const filteredCategories = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return categories
      .filter(([cat]) => selectedCat === "all" || cat === selectedCat)
      .map(([cat, list]) => {
        const items = list.filter(
          (p: any) =>
            !q ||
            String(p.label || "").toLowerCase().includes(q) ||
            String(p.description || "").toLowerCase().includes(q) ||
            cat.toLowerCase().includes(q)
        );
        return [cat, items] as [string, any[]];
      })
      .filter(([, items]) => items.length > 0);
  }, [categories, permSearch, selectedCat]);

  const toggleCat = (cat: string) => {
    setExpandedCats((prev) => ({ ...prev, [cat]: prev[cat] === false ? true : !(prev[cat] ?? true) }));
  };

  const filteredOverrideUsers = useMemo(() => {
    const q = overrideUserSearch.trim().toLowerCase();
    if (!q) return configurableUsers;
    return configurableUsers.filter(
      (u: any) =>
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.role || "").toLowerCase().includes(q)
    );
  }, [configurableUsers, overrideUserSearch]);

  const tabOptions = useMemo(
    () => [
      ...(canEditRoleDefaults ? [{ value: "defaults" as const, label: "Defaults" }] : []),
      { value: "roles" as const, label: "Roles" },
      { value: "overrides" as const, label: "Overrides" },
    ],
    [canEditRoleDefaults]
  );

  return (
    <Box w="full" minW={0}>
      <MobileScreen pb="calc(154px + env(safe-area-inset-bottom, 0px))">
        <VStack align="stretch" spacing={3.5}>
          {/* Animated Native Segmented Tabs */}
          <MobileSegmentedControl<"defaults" | "roles" | "overrides">
            layoutId="sa-perms-seg"
            value={tab}
            onChange={setTab}
            options={tabOptions}
          />

          {/* TAB 1: ROLE DEFAULTS */}
          {tab === "defaults" && canEditRoleDefaults && (
            <VStack align="stretch" spacing={3.5}>
              {/* Role Selector Card + Coverage */}
              <MobileCard p={4} onClick={roleSheet.onOpen}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Flex align="center" gap={3} minW={0}>
                    <Flex
                      w="42px"
                      h="42px"
                      borderRadius="14px"
                      backgroundImage={t.accentGradient}
                      color="white"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={FiShield} boxSize="19px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em">
                        Editing Role Defaults
                      </Text>
                      <Text fontSize="16px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {roleLabels.get(selectedRole) || selectedRole}
                      </Text>
                    </Box>
                  </Flex>
                  <Flex
                    align="center"
                    gap={1}
                    px={2.5}
                    py={1}
                    borderRadius="full"
                    bg={t.subtleBg}
                    color={t.heading}
                    fontSize="11.5px"
                    fontWeight="700"
                    flexShrink={0}
                  >
                    <Text>Change</Text>
                    <Icon as={FiChevronDown} boxSize="14px" />
                  </Flex>
                </Flex>

                <Box mt={3.5}>
                  <Flex justify="space-between" align="center" mb={1.5}>
                    <Text fontSize="11.5px" fontWeight="700" color={t.muted}>
                      Permission Coverage
                    </Text>
                    <Text fontSize="12px" fontWeight="800" color={t.accentSoftText} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {enabledCount} / {totalPerms} ({coveragePct}%)
                    </Text>
                  </Flex>
                  <Box h="7px" w="full" borderRadius="full" bg={t.subtleBg} overflow="hidden">
                    <Box h="full" w={`${coveragePct}%`} backgroundImage={t.accentGradient} transition="width 0.3s ease" />
                  </Box>
                </Box>
              </MobileCard>

              <MobileSearchBar
                value={permSearch}
                onChange={setPermSearch}
                placeholder="Search permissions..."
              />

              {/* Horizontal Category Chips */}
              <Flex
                w="full"
                gap={2}
                overflowX="auto"
                pb={0.5}
                pr={1}
                sx={{
                  WebkitOverflowScrolling: "touch",
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                <MobileChip
                  label="All"
                  count={totalPerms}
                  active={selectedCat === "all"}
                  onClick={() => setSelectedCat("all")}
                />
                {categories.map(([cat, list]) => (
                  <MobileChip
                    key={cat}
                    label={cat}
                    count={`${list.filter((p: any) => Boolean(roleDraft?.[p.key])).length}/${list.length}`}
                    active={selectedCat === cat}
                    onClick={() => setSelectedCat(cat)}
                  />
                ))}
              </Flex>

              {loading ? (
                <Flex py={12} justify="center">
                  <Spinner color={t.accent} />
                </Flex>
              ) : filteredCategories.length === 0 ? (
                <MobileEmptyState
                  icon={FiShield}
                  title="No permissions found"
                  description="Try clearing your search or selecting a different module."
                  actionLabel="Reset Filter"
                  onAction={() => {
                    setPermSearch("");
                    setSelectedCat("all");
                  }}
                />
              ) : (
                <VStack align="stretch" spacing={3}>
                  {filteredCategories.map(([cat, items]) => {
                    const isOpen = expandedCats[cat] ?? true;
                    const enabledInCat = items.filter((p: any) => Boolean(roleDraft?.[p.key])).length;
                    return (
                      <MobileCard key={cat} p={0}>
                        <Flex
                          as="button"
                          type="button"
                          w="full"
                          px={4}
                          py={3.5}
                          align="center"
                          justify="space-between"
                          gap={3}
                          onClick={() => toggleCat(cat)}
                          _active={{ bg: t.pressedBg }}
                        >
                          <Box textAlign="left" minW={0}>
                            <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                              {cat}
                            </Text>
                            <Text fontSize="11.5px" color={t.muted} fontWeight="600">
                              {enabledInCat} of {items.length} enabled
                            </Text>
                          </Box>
                          <Flex align="center" gap={2} flexShrink={0}>
                            <Badge
                              colorScheme={enabledInCat === items.length ? "green" : enabledInCat > 0 ? "blue" : "gray"}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              py="2px"
                              fontSize="10.5px"
                              fontWeight="800"
                            >
                              {enabledInCat}/{items.length}
                            </Badge>
                            <Icon as={isOpen ? FiChevronUp : FiChevronDown} boxSize="18px" color={t.muted} />
                          </Flex>
                        </Flex>
                        <Collapse in={isOpen} animateOpacity>
                          <Box borderTopWidth="1px" borderColor={t.divider}>
                            <Flex
                              px={4}
                              py={2}
                              gap={2}
                              justify="flex-end"
                              bg={t.subtleBg}
                              borderBottomWidth="1px"
                              borderColor={t.divider}
                            >
                              <Button
                                size="xs"
                                h="30px"
                                px={3}
                                borderRadius="full"
                                variant="outline"
                                borderColor={t.border}
                                onClick={() => items.forEach((p: any) => onRoleToggle(p.key, true))}
                              >
                                Enable All
                              </Button>
                              <Button
                                size="xs"
                                h="30px"
                                px={3}
                                borderRadius="full"
                                variant="ghost"
                                onClick={() => items.forEach((p: any) => onRoleToggle(p.key, false))}
                              >
                                Clear
                              </Button>
                            </Flex>
                            {items.map((perm: any, idx: number) => {
                              const checked = Boolean(roleDraft?.[perm.key]);
                              return (
                                <Flex
                                  key={perm.key}
                                  px={4}
                                  py={3.5}
                                  align="center"
                                  justify="space-between"
                                  gap={3.5}
                                  borderTopWidth={idx > 0 ? "1px" : "0"}
                                  borderColor={t.divider}
                                  onClick={() => onRoleToggle(perm.key, !checked)}
                                  cursor="pointer"
                                  _active={{ bg: t.pressedBg }}
                                >
                                  <Box flex="1" minW={0}>
                                    <Text fontSize="13.5px" fontWeight="700" color={t.heading} lineHeight="1.25">
                                      {perm.label}
                                    </Text>
                                    {perm.description && (
                                      <Text fontSize="11.5px" color={t.muted} mt={0.5} lineHeight="1.35" noOfLines={2}>
                                        {perm.description}
                                      </Text>
                                    )}
                                  </Box>
                                  <Box onClick={(e) => e.stopPropagation()} flexShrink={0}>
                                    <Switch
                                      aria-label={perm.label}
                                      isChecked={checked}
                                      colorScheme="blue"
                                      size="md"
                                      onChange={(e) => onRoleToggle(perm.key, e.target.checked)}
                                    />
                                  </Box>
                                </Flex>
                              );
                            })}
                          </Box>
                        </Collapse>
                      </MobileCard>
                    );
                  })}
                </VStack>
              )}
            </VStack>
          )}

          {/* TAB 2: ROLE ASSIGNMENT */}
          {tab === "roles" && (
            <VStack align="stretch" spacing={3.5}>
              <MobileCard p={4} onClick={assignUserSheet.onOpen}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Flex align="center" gap={3} minW={0}>
                    <Flex
                      w="42px"
                      h="42px"
                      borderRadius="14px"
                      bg={t.accentSoftBg}
                      color={t.accentSoftText}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={FiUserCheck} boxSize="19px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em">
                        Selected Employee
                      </Text>
                      <Text fontSize="15px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {selectedAssignmentUser?.name || "Tap to choose employee"}
                      </Text>
                      {selectedAssignmentUser?.username && (
                        <Text fontSize="11.5px" color={t.muted} noOfLines={1}>
                          {selectedAssignmentUser.username}
                        </Text>
                      )}
                    </Box>
                  </Flex>
                  <Icon as={FiChevronRight} boxSize="18px" color={t.muted} flexShrink={0} />
                </Flex>
              </MobileCard>

              {selectedAssignmentUser ? (
                <MobileCard p={4}>
                  <Text fontSize="12px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em" mb={3}>
                    Operational Access Role
                  </Text>
                  <VStack align="stretch" spacing={2}>
                    {[
                      { value: "", label: "No additional access role", desc: "Uses standard organizational role only" },
                      ...assignmentRoles.map((r: any) => ({
                        value: r.value,
                        label: r.label,
                        desc: `Grants ${r.label} operational privileges`,
                      })),
                    ].map((opt) => {
                      const selected = assignmentRole === opt.value;
                      return (
                        <Flex
                          key={opt.value || "none"}
                          as="button"
                          type="button"
                          w="full"
                          textAlign="left"
                          align="center"
                          justify="space-between"
                          gap={3}
                          p={3.5}
                          borderRadius="16px"
                          borderWidth="1.5px"
                          borderColor={selected ? t.accent : t.border}
                          bg={selected ? t.accentSoftBg : t.subtleBg}
                          onClick={() => setAssignmentRole(opt.value)}
                          _active={{ transform: "scale(0.985)" }}
                        >
                          <Box minW={0}>
                            <Text fontSize="14px" fontWeight="800" color={t.heading}>
                              {opt.label}
                            </Text>
                            <Text fontSize="11.5px" color={t.muted} mt={0.5}>
                              {opt.desc}
                            </Text>
                          </Box>
                          <Flex
                            w="24px"
                            h="24px"
                            borderRadius="full"
                            borderWidth={selected ? "0" : "2px"}
                            borderColor={t.border}
                            bg={selected ? t.accent : "transparent"}
                            color="white"
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            {selected && <Icon as={FiCheck} boxSize="14px" />}
                          </Flex>
                        </Flex>
                      );
                    })}
                  </VStack>
                  <Text fontSize="11.5px" color={t.muted} mt={3} lineHeight="1.4">
                    Changing the access role resets this user&apos;s individual permission overrides.
                  </Text>
                </MobileCard>
              ) : (
                <MobileEmptyState
                  icon={FiUserCheck}
                  title="Pick an employee"
                  description="Choose an employee to assign or remove an operational access role without changing their hierarchy."
                  actionLabel="Select Employee"
                  onAction={assignUserSheet.onOpen}
                />
              )}
            </VStack>
          )}

          {/* TAB 3: USER OVERRIDES */}
          {tab === "overrides" && (
            <VStack align="stretch" spacing={3.5}>
              <MobileCard p={4} onClick={overrideUserSheet.onOpen}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Flex align="center" gap={3} minW={0}>
                    <Flex
                      w="42px"
                      h="42px"
                      borderRadius="14px"
                      bg="rgba(245, 158, 11, 0.14)"
                      color="orange.500"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={FiUsers} boxSize="19px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em">
                        User Override Target
                      </Text>
                      <Text fontSize="15px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {selectedUser?.name || "Tap to choose user"}
                      </Text>
                      {selectedUser?.role && (
                        <Text fontSize="11.5px" color={t.muted} noOfLines={1}>
                          {roleLabels.get(selectedUser.role) || selectedUser.role} · {selectedUser.username}
                        </Text>
                      )}
                    </Box>
                  </Flex>
                  <Icon as={FiChevronRight} boxSize="18px" color={t.muted} flexShrink={0} />
                </Flex>
              </MobileCard>

              {selectedUser ? (
                <VStack align="stretch" spacing={3}>
                  {Object.entries(userGroupedCatalog).map(([cat, list]) => (
                    <MobileCard key={cat} p={0}>
                      <Box px={4} py={3} bg={t.subtleBg} borderBottomWidth="1px" borderColor={t.divider}>
                        <Text fontSize="12.5px" fontWeight="800" color={t.heading}>
                          {cat}
                        </Text>
                      </Box>
                      {list.map((perm: any, idx: number) => {
                        const explicit = userDraft[perm.key];
                        const state = typeof explicit === "boolean" ? (explicit ? "allow" : "deny") : "inherit";
                        const effective = Boolean(userEffectiveDraft[perm.key]);
                        return (
                          <Box
                            key={perm.key}
                            p={4}
                            borderTopWidth={idx > 0 ? "1px" : "0"}
                            borderColor={t.divider}
                          >
                            <Flex justify="space-between" align="start" gap={2} mb={2.5}>
                              <Box minW={0}>
                                <Text fontSize="13.5px" fontWeight="700" color={t.heading}>
                                  {perm.label}
                                </Text>
                                {perm.description && (
                                  <Text fontSize="11.5px" color={t.muted} mt={0.5} noOfLines={2}>
                                    {perm.description}
                                  </Text>
                                )}
                              </Box>
                              <Badge
                                colorScheme={state === "allow" ? "green" : state === "deny" ? "red" : effective ? "blue" : "gray"}
                                variant="subtle"
                                borderRadius="full"
                                px={2.5}
                                py="2px"
                                fontSize="9.5px"
                                fontWeight="800"
                                flexShrink={0}
                              >
                                {state === "inherit" ? (effective ? "INHERIT · ON" : "INHERIT · OFF") : state.toUpperCase()}
                              </Badge>
                            </Flex>
                            <MobileSegmentedControl
                              layoutId={`ovr-${perm.key}`}
                              size="sm"
                              value={state}
                              onChange={(val) => onUserOverride(perm.key, val)}
                              options={[
                                { value: "inherit", label: "Inherit" },
                                { value: "allow", label: "Allow" },
                                { value: "deny", label: "Deny" },
                              ]}
                            />
                          </Box>
                        );
                      })}
                    </MobileCard>
                  ))}
                </VStack>
              ) : (
                <MobileEmptyState
                  icon={FiUsers}
                  title="Select a user"
                  description="Choose any user to customize individual Allow or Deny permission exceptions."
                  actionLabel="Choose User"
                  onAction={overrideUserSheet.onOpen}
                />
              )}
            </VStack>
          )}
        </VStack>
      </MobileScreen>

      {/* Subtle Bottom Fade Scrim Behind Floating Save + Dock */}
      <Box
        position="fixed"
        left={0}
        right={0}
        bottom={0}
        h="160px"
        zIndex={830}
        pointerEvents="none"
        backgroundImage={`linear-gradient(to top, ${t.canvasBg} 52%, transparent 100%)`}
      />

      {/* Floating Save Pill Bar Above Bottom Dock */}
      {((tab === "defaults" && canEditRoleDefaults) ||
        (tab === "roles" && Boolean(selectedAssignmentUser)) ||
        (tab === "overrides" && Boolean(selectedUser))) && (
        <Box
          position="fixed"
          left={3}
          right={3}
          bottom={MOBILE_BAR_BOTTOM_OFFSET}
          zIndex={850}
          maxW="500px"
          mx="auto"
        >
          <Flex
            align="center"
            justify="space-between"
            gap={3}
            px={4}
            py={2.5}
            borderRadius="20px"
            bg={t.dockBg}
            backdropFilter="blur(20px)"
            sx={{ WebkitBackdropFilter: "blur(20px)" }}
            borderWidth="1px"
            borderColor={t.dockBorder}
            boxShadow={`0 10px 28px -8px ${hexToRgba("#000000", 0.25)}`}
          >
            <Box minW={0}>
              <Text fontSize="12.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                {tab === "defaults"
                  ? `${enabledCount} enabled`
                  : tab === "roles"
                    ? selectedAssignmentUser?.name
                    : selectedUser?.name}
              </Text>
              <Text fontSize="10.5px" color={t.muted} fontWeight="600" noOfLines={1}>
                {tab === "defaults"
                  ? `${roleLabels.get(selectedRole) || selectedRole} defaults`
                  : tab === "roles"
                    ? "Access role assignment"
                    : "Individual overrides"}
              </Text>
            </Box>
            <Button
              h="40px"
              px={5}
              borderRadius="full"
              backgroundImage={t.accentGradient}
              color="white"
              fontSize="13px"
              fontWeight="800"
              isLoading={saving}
              isDisabled={
                tab === "roles" &&
                assignmentRole === String(selectedAssignmentUser?.accessRole || "")
              }
              onClick={() => {
                if (tab === "defaults") onSaveRole();
                else if (tab === "roles") onSaveRoleAssignment();
                else onSaveUserOverrides();
              }}
              flexShrink={0}
            >
              Save
            </Button>
          </Flex>
        </Box>
      )}

      {/* Role Picker Sheet */}
      <MobileBottomSheetModal
        isOpen={roleSheet.isOpen}
        onClose={roleSheet.onClose}
        title="Select Role"
        subtitle="Edit company-wide permission defaults"
      >
        <MobileListGroup>
          {roles.map((r: any) => {
            const active = r.value === selectedRole;
            return (
              <MobileListRow
                key={r.value}
                icon={FiShield}
                title={r.label}
                trailing={
                  active ? (
                    <Flex w="24px" h="24px" borderRadius="full" bg={t.accent} color="white" align="center" justify="center">
                      <Icon as={FiCheck} boxSize="14px" />
                    </Flex>
                  ) : null
                }
                onClick={() => {
                  setSelectedRole(r.value);
                  roleSheet.onClose();
                }}
              />
            );
          })}
        </MobileListGroup>
      </MobileBottomSheetModal>

      {/* Role Assignment User Sheet */}
      <MobileBottomSheetModal
        isOpen={assignUserSheet.isOpen}
        onClose={assignUserSheet.onClose}
        title="Find Employee"
        subtitle="Search by name, email, or code"
      >
        <VStack align="stretch" spacing={3}>
          <Flex gap={2}>
            <Box flex="1" minW={0}>
              <MobileSearchBar
                value={assignmentSearch}
                onChange={setAssignmentSearch}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSearchAssignmentUsers();
                  }
                }}
                placeholder="Search employees..."
              />
            </Box>
            <Button
              h="46px"
              px={4}
              borderRadius="16px"
              backgroundImage={t.accentGradient}
              color="white"
              fontSize="13px"
              fontWeight="700"
              onClick={onSearchAssignmentUsers}
            >
              Go
            </Button>
          </Flex>
          <MobileListGroup>
            {assignmentUsers.map((u: any) => (
              <MobileListRow
                key={u._id}
                leading={<PrivateAvatar size="sm" name={u.name} borderRadius="12px" bg={t.accentSoftBg} color={t.accentSoftText} />}
                title={u.name}
                subtitle={`${u.username}${u.code ? ` · #${u.code}` : ""}`}
                trailing={
                  u._id === selectedAssignmentUserId ? (
                    <Icon as={FiCheck} color={t.accent} boxSize="18px" />
                  ) : undefined
                }
                onClick={() => {
                  setSelectedAssignmentUserId(u._id);
                  assignUserSheet.onClose();
                }}
              />
            ))}
          </MobileListGroup>
        </VStack>
      </MobileBottomSheetModal>

      {/* Override User Sheet */}
      <MobileBottomSheetModal
        isOpen={overrideUserSheet.isOpen}
        onClose={overrideUserSheet.onClose}
        title="Select User"
        subtitle={`${configurableUsers.length} configurable accounts`}
      >
        <VStack align="stretch" spacing={3}>
          <MobileSearchBar
            value={overrideUserSearch}
            onChange={setOverrideUserSearch}
            placeholder="Search name or email..."
          />
          <MobileListGroup>
            {filteredOverrideUsers.map((u: any) => (
              <MobileListRow
                key={u._id}
                leading={<PrivateAvatar size="sm" name={u.name} borderRadius="12px" bg={t.accentSoftBg} color={t.accentSoftText} />}
                title={u.name}
                subtitle={`${roleLabels.get(u.role) || u.role} · ${u.username}`}
                trailing={
                  u._id === selectedUserId ? (
                    <Icon as={FiCheck} color={t.accent} boxSize="18px" />
                  ) : undefined
                }
                onClick={() => {
                  setSelectedUserId(u._id);
                  overrideUserSheet.onClose();
                }}
              />
            ))}
          </MobileListGroup>
        </VStack>
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobilePermissionsScreen;
