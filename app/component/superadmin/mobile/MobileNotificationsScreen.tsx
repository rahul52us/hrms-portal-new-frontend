"use client";

import React, { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Icon,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBell,
  FiBriefcase,
  FiCheck,
  FiChevronDown,
  FiEye,
  FiMessageSquare,
  FiSend,
  FiSliders,
  FiUsers,
} from "react-icons/fi";
import { formatRoleLabel } from "@/app/config/utils/roleAccess";
import { hexToRgba } from "@/app/theme/theme";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileEmptyState,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSearchBar,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";
import { MOBILE_BAR_BOTTOM_OFFSET } from "./useSuperadminMobile";

type Step = "audience" | "compose" | "preview";

interface MobileNotificationsScreenProps {
  companyOptions: any[];
  selectedCompanyId: string;
  setSelectedCompanyId: (id: string) => void;
  selectedCompany: any;
  platformBrandName: string;
  filterOptions: any;
  filters: { role: string; department: string; manager: string; status: string };
  updateFilter: (key: string, value: any) => void;
  resetFilters: () => void;
  search: string;
  setSearch: (val: string) => void;
  users: any[];
  filteredUsers: any[];
  isLoadingUsers: boolean;
  recipientMode: "selected" | "all";
  setRecipientMode: (m: "selected" | "all") => void;
  selectedUserIds: string[];
  toggleUser: (id: string) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;
  recipientCount: number;
  notificationType: "announcement" | "custom";
  selectType: (type: "announcement" | "custom") => void;
  subject: string;
  setSubject: (val: string) => void;
  message: string;
  setMessage: (val: string) => void;
  ctaText: string;
  setCtaText: (val: string) => void;
  ctaUrl: string;
  setCtaUrl: (val: string) => void;
  priority: string;
  setPriority: (val: string) => void;
  sampleUser: any;
  previewSubject: string;
  previewMessage: string;
  openConfirm: () => void;
}

const MobileNotificationsScreen: React.FC<MobileNotificationsScreenProps> = ({
  companyOptions,
  selectedCompanyId,
  setSelectedCompanyId,
  selectedCompany,
  platformBrandName,
  filterOptions,
  filters,
  updateFilter,
  resetFilters,
  search,
  setSearch,
  filteredUsers,
  isLoadingUsers,
  recipientMode,
  setRecipientMode,
  selectedUserIds,
  toggleUser,
  selectAllFiltered,
  clearSelection,
  recipientCount,
  notificationType,
  selectType,
  subject,
  setSubject,
  message,
  setMessage,
  ctaText,
  setCtaText,
  ctaUrl,
  setCtaUrl,
  priority,
  setPriority,
  sampleUser,
  previewSubject,
  previewMessage,
  openConfirm,
}) => {
  const t = useMobileAppTokens();
  const [step, setStep] = useState<Step>("audience");
  const companySheet = useDisclosure();
  const filterSheet = useDisclosure();

  const activeFiltersCount = [
    filters.role,
    filters.department,
    filters.manager,
    filters.status,
  ].filter(Boolean).length;

  const stepIndex = step === "audience" ? 0 : step === "compose" ? 1 : 2;
  const goTo = (next: Step) => {
    setStep(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <Box w="full" minW={0}>
      <MobileScreen pb="calc(176px + env(safe-area-inset-bottom, 0px))">
        <VStack align="stretch" spacing={3.5}>
          {/* 3-Step Visual Progress Header */}
          <MobileCard p={3.5}>
            <SimpleGrid columns={3} spacing={2}>
              {[
                { id: "audience" as Step, label: "Audience", icon: FiUsers },
                { id: "compose" as Step, label: "Compose", icon: FiMessageSquare },
                { id: "preview" as Step, label: "Preview", icon: FiEye },
              ].map((s, idx) => {
                const active = idx === stepIndex;
                const done = idx < stepIndex;
                return (
                  <Flex
                    key={s.id}
                    as="button"
                    type="button"
                    onClick={() => goTo(s.id)}
                    direction="column"
                    align="center"
                    gap={1.5}
                    py={2}
                    borderRadius="14px"
                    bg={active ? t.accentSoftBg : "transparent"}
                    _active={{ transform: "scale(0.95)" }}
                  >
                    <Flex
                      w="30px"
                      h="30px"
                      borderRadius="full"
                      bg={active || done ? t.accent : t.subtleBg}
                      color={active || done ? "white" : t.muted}
                      align="center"
                      justify="center"
                    >
                      <Icon as={done ? FiCheck : s.icon} boxSize="14px" />
                    </Flex>
                    <Text
                      fontSize="11px"
                      fontWeight={active ? "800" : "600"}
                      color={active ? t.accentSoftText : t.muted}
                    >
                      {s.label}
                    </Text>
                  </Flex>
                );
              })}
            </SimpleGrid>
          </MobileCard>

          {/* STEP 1: AUDIENCE */}
          {step === "audience" && (
            <VStack align="stretch" spacing={3}>
              {/* Company Selector Card */}
              <MobileCard p={3.5} onClick={companySheet.onOpen}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Flex align="center" gap={3} minW={0}>
                    <Flex
                      w="40px"
                      h="40px"
                      borderRadius="13px"
                      backgroundImage={t.accentGradient}
                      color="white"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={FiBriefcase} boxSize="18px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em">
                        Target Company
                      </Text>
                      <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {selectedCompany?.company_name || "Select company"}
                      </Text>
                    </Box>
                  </Flex>
                  <Icon as={FiChevronDown} boxSize="18px" color={t.muted} flexShrink={0} />
                </Flex>
              </MobileCard>

              {/* Search + Filter Trigger */}
              <MobileSearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search recipients..."
                trailing={
                  <Box position="relative" flexShrink={0}>
                    <Flex
                      as="button"
                      type="button"
                      aria-label="Open filters"
                      onClick={filterSheet.onOpen}
                      w="46px"
                      h="46px"
                      borderRadius="16px"
                      bg={activeFiltersCount ? t.accent : t.cardBg}
                      color={activeFiltersCount ? "white" : t.heading}
                      borderWidth="1px"
                      borderColor={activeFiltersCount ? t.accent : t.border}
                      boxShadow={t.cardShadow}
                      align="center"
                      justify="center"
                      _active={{ transform: "scale(0.93)" }}
                    >
                      <Icon as={FiSliders} boxSize="18px" />
                    </Flex>
                    {activeFiltersCount > 0 && (
                      <Flex
                        position="absolute"
                        top="-4px"
                        right="-4px"
                        w="18px"
                        h="18px"
                        borderRadius="full"
                        bg="red.500"
                        color="white"
                        fontSize="10px"
                        fontWeight="800"
                        align="center"
                        justify="center"
                        borderWidth="2px"
                        borderColor={t.canvasBg}
                      >
                        {activeFiltersCount}
                      </Flex>
                    )}
                  </Box>
                }
              />

              {/* Quick Selection Pills */}
              <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
                <Text fontSize="12px" fontWeight="700" color={t.muted}>
                  {recipientCount} of {filteredUsers.length} selected
                </Text>
                <Flex gap={1.5}>
                  <Button
                    size="xs"
                    h="34px"
                    px={3}
                    borderRadius="full"
                    variant={recipientMode === "all" ? "solid" : "outline"}
                    colorScheme="blue"
                    onClick={() => setRecipientMode("all")}
                  >
                    All ({filteredUsers.length})
                  </Button>
                  <Button
                    size="xs"
                    h="34px"
                    px={3}
                    borderRadius="full"
                    variant="outline"
                    onClick={selectAllFiltered}
                  >
                    Visible
                  </Button>
                  <Button
                    size="xs"
                    h="34px"
                    px={3}
                    borderRadius="full"
                    variant="ghost"
                    onClick={clearSelection}
                  >
                    Clear
                  </Button>
                </Flex>
              </Flex>

              {recipientMode === "all" && (
                <Box px={3.5} py={2.5} borderRadius="14px" bg={t.accentSoftBg} borderWidth="1px" borderColor={t.accent}>
                  <Text fontSize="12px" fontWeight="700" color={t.accentSoftText}>
                    {recipientCount > 0
                      ? `Broadcasting to all ${recipientCount} matching ${recipientCount === 1 ? "employee" : "employees"}. Tap \u201cClear\u201d to pick individuals.`
                      : "No matching employees found for this company/filter."}
                  </Text>
                </Box>
              )}

              {isLoadingUsers ? (
                <Flex py={12} justify="center">
                  <Spinner color={t.accent} />
                </Flex>
              ) : filteredUsers.length === 0 ? (
                <MobileEmptyState
                  icon={FiUsers}
                  title="No recipients found"
                  description="No employees match your current filters."
                  actionLabel={activeFiltersCount || search ? "Reset Filters" : undefined}
                  onAction={() => {
                    setSearch("");
                    resetFilters();
                  }}
                />
              ) : (
                <VStack align="stretch" spacing={2}>
                  {filteredUsers.map((user: any) => {
                    const checked = recipientMode === "all" || selectedUserIds.includes(user._id);
                    const disabled = recipientMode === "all";
                    return (
                      <MobileCard
                        key={user._id}
                        p={3.5}
                        borderColor={checked ? t.accent : t.border}
                        bg={checked ? t.accentSoftBg : t.cardBg}
                        onClick={!disabled ? () => toggleUser(user._id) : undefined}
                      >
                        <Flex align="center" gap={3}>
                          <PrivateAvatar
                            size="sm"
                            w="40px"
                            h="40px"
                            borderRadius="13px"
                            name={user.name}
                            bgGradient={t.accentGradient}
                            color="white"
                            fontWeight="800"
                            flexShrink={0}
                          />
                          <Box flex="1" minW={0}>
                            <Text fontSize="14px" fontWeight="800" color={t.heading} noOfLines={1}>
                              {user.name}
                            </Text>
                            <Text fontSize="11.5px" color={t.muted} noOfLines={1}>
                              {user.username}
                            </Text>
                            <Flex gap={1.5} mt={1.5} flexWrap="wrap">
                              <Badge bg={t.subtleBg} color={t.body} borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="700">
                                {formatRoleLabel(user.role)}
                              </Badge>
                              {user.department && (
                                <Badge colorScheme="blue" variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="700">
                                  {user.department}
                                </Badge>
                              )}
                            </Flex>
                          </Box>
                          <Flex
                            w="26px"
                            h="26px"
                            borderRadius="full"
                            borderWidth={checked ? "0" : "2px"}
                            borderColor={t.border}
                            bg={checked ? t.accent : t.cardBg}
                            color="white"
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            {checked && <Icon as={FiCheck} boxSize="14px" />}
                          </Flex>
                        </Flex>
                      </MobileCard>
                    );
                  })}
                </VStack>
              )}
            </VStack>
          )}

          {/* STEP 2: COMPOSE */}
          {step === "compose" && (
            <VStack align="stretch" spacing={3.5}>
              <SimpleGrid columns={2} spacing={2.5}>
                {[
                  { id: "announcement" as const, label: "Announcement", desc: "Company update", icon: FiBell },
                  { id: "custom" as const, label: "Custom", desc: "Free-form email", icon: FiMessageSquare },
                ].map((tpl) => {
                  const selected = notificationType === tpl.id;
                  return (
                    <MobileCard
                      key={tpl.id}
                      p={3.5}
                      borderColor={selected ? t.accent : t.border}
                      bg={selected ? t.accentSoftBg : t.cardBg}
                      onClick={() => selectType(tpl.id)}
                    >
                      <Flex
                        w="34px"
                        h="34px"
                        borderRadius="11px"
                        bg={selected ? t.accent : t.subtleBg}
                        color={selected ? "white" : t.heading}
                        align="center"
                        justify="center"
                        mb={2}
                      >
                        <Icon as={tpl.icon} boxSize="16px" />
                      </Flex>
                      <Text fontSize="13.5px" fontWeight="800" color={t.heading}>
                        {tpl.label}
                      </Text>
                      <Text fontSize="11px" color={t.muted}>
                        {tpl.desc}
                      </Text>
                    </MobileCard>
                  );
                })}
              </SimpleGrid>

              <MobileCard p={4}>
                <VStack align="stretch" spacing={4}>
                  <FormControl>
                    <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em">
                      Priority
                    </FormLabel>
                    <MobileSegmentedControl
                      layoutId="notify-prio-seg"
                      size="sm"
                      value={priority}
                      onChange={setPriority}
                      options={[
                        { value: "Normal", label: "Normal" },
                        { value: "Important", label: "Important" },
                        { value: "Urgent", label: "Urgent" },
                      ]}
                    />
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em">
                      Subject
                    </FormLabel>
                    <Input
                      h="46px"
                      borderRadius="14px"
                      bg={t.subtleBg}
                      borderColor={t.border}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Email subject line..."
                    />
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em">
                      Message
                    </FormLabel>
                    <Textarea
                      minH="150px"
                      borderRadius="14px"
                      bg={t.subtleBg}
                      borderColor={t.border}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your update..."
                    />
                    <Flex gap={1.5} mt={2} flexWrap="wrap">
                      {[
                        { label: "+ Name", token: "{{user_name}}" },
                        { label: "+ Company", token: "{{company_name}}" },
                        { label: "+ Dept", token: "{{department}}" },
                      ].map((chip) => (
                        <Button
                          key={chip.token}
                          size="xs"
                          h="34px"
                          px={3}
                          borderRadius="full"
                          variant="outline"
                          onClick={() => setMessage(`${message}${message.endsWith(" ") || !message ? "" : " "}${chip.token}`)}
                        >
                          {chip.label}
                        </Button>
                      ))}
                    </Flex>
                  </FormControl>

                  <SimpleGrid columns={1} spacing={3}>
                    <FormControl>
                      <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em">
                        Button Label (Optional)
                      </FormLabel>
                      <Input
                        h="44px"
                        borderRadius="14px"
                        bg={t.subtleBg}
                        borderColor={t.border}
                        value={ctaText}
                        onChange={(e) => setCtaText(e.target.value)}
                        placeholder="Open portal"
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.06em">
                        Button URL (Optional)
                      </FormLabel>
                      <Input
                        h="44px"
                        borderRadius="14px"
                        bg={t.subtleBg}
                        borderColor={t.border}
                        value={ctaUrl}
                        onChange={(e) => setCtaUrl(e.target.value)}
                        placeholder="https://example.com"
                      />
                    </FormControl>
                  </SimpleGrid>
                </VStack>
              </MobileCard>
            </VStack>
          )}

          {/* STEP 3: PREVIEW */}
          {step === "preview" && (
            <VStack align="stretch" spacing={3.5}>
              {recipientCount < 1 && (
                <Box
                  px={4}
                  py={3}
                  borderRadius="16px"
                  bg="rgba(245, 158, 11, 0.14)"
                  borderWidth="1px"
                  borderColor="orange.300"
                >
                  <Flex align="center" justify="space-between" gap={3}>
                    <Text fontSize="12.5px" fontWeight="700" color="orange.600" _dark={{ color: "orange.300" }}>
                      Select at least 1 recipient before sending.
                    </Text>
                    <Button size="xs" borderRadius="full" colorScheme="orange" onClick={() => goTo("audience")} flexShrink={0}>
                      Pick
                    </Button>
                  </Flex>
                </Box>
              )}

              <MobileListGroup>
                <MobileListRow
                  icon={FiBriefcase}
                  title={selectedCompany?.company_name || "No company"}
                  subtitle="Target tenant"
                />
                <MobileListRow
                  icon={FiUsers}
                  title={`${recipientCount} recipient${recipientCount === 1 ? "" : "s"}`}
                  subtitle={`Priority: ${priority} · ${notificationType === "announcement" ? "Announcement" : "Custom"}`}
                />
              </MobileListGroup>

              {/* Realistic Email Card */}
              <Box
                bg="white"
                color="gray.800"
                borderRadius="24px"
                overflow="hidden"
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
              >
                <Box p={4} bg="gray.50" borderBottomWidth="1px" borderColor="gray.200">
                  <Badge colorScheme={priority === "Urgent" ? "red" : priority === "Important" ? "orange" : "blue"} borderRadius="full" px={2.5} py="2px" fontSize="9.5px" fontWeight="800" mb={2}>
                    {priority.toUpperCase()}
                  </Badge>
                  <Text fontSize="16px" fontWeight="800" color="gray.900" lineHeight="1.3">
                    {previewSubject || "Email subject"}
                  </Text>
                  <Text fontSize="11.5px" color="gray.500" mt={1}>
                    From {platformBrandName} · To {sampleUser?.name || "Example Employee"}
                  </Text>
                </Box>
                <Box p={4}>
                  <Text fontSize="13.5px" mb={2.5}>
                    Hi {sampleUser?.name || "Example Employee"},
                  </Text>
                  <Text fontSize="13.5px" color="gray.700" whiteSpace="pre-wrap" lineHeight="1.65">
                    {previewMessage || "Your message preview appears here."}
                  </Text>
                  {ctaText && ctaUrl && (
                    <Button mt={4} size="sm" borderRadius="full" colorScheme="blue">
                      {ctaText}
                    </Button>
                  )}
                  <Text mt={5} fontSize="12.5px" color="gray.500">
                    Regards,<br />
                    <Box as="span" fontWeight="800" color="gray.700">
                      {selectedCompany?.company_name || "Company"} Team
                    </Box>
                  </Text>
                </Box>
              </Box>
            </VStack>
          )}
        </VStack>
      </MobileScreen>

      {/* Subtle Bottom Fade Scrim Behind Floating Step Bar + Dock */}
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

      {/* Floating Wizard Action Bar Perched Safely Above Bottom Dock */}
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
          gap={2.5}
          px={3.5}
          py={2.5}
          borderRadius="20px"
          bg={t.dockBg}
          backdropFilter="blur(20px)"
          sx={{ WebkitBackdropFilter: "blur(20px)" }}
          borderWidth="1px"
          borderColor={t.dockBorder}
          boxShadow={`0 10px 28px -8px ${hexToRgba("#000000", 0.25)}`}
        >
          {step === "audience" ? (
            <Box minW={0} pl={1}>
              <Text fontSize="12.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                {recipientCount} selected
              </Text>
              <Text fontSize="10.5px" color={t.muted} fontWeight="600">
                Step 1 of 3
              </Text>
            </Box>
          ) : (
            <Button
              h="40px"
              px={4}
              borderRadius="full"
              variant="outline"
              borderColor={t.border}
              leftIcon={<FiArrowLeft />}
              fontSize="13px"
              fontWeight="700"
              onClick={() => goTo(step === "preview" ? "compose" : "audience")}
            >
              Back
            </Button>
          )}

          {step === "audience" && (
            <Button
              h="42px"
              px={5}
              borderRadius="full"
              backgroundImage={t.accentGradient}
              color="white"
              rightIcon={<FiArrowRight />}
              fontSize="13px"
              fontWeight="800"
              onClick={() => goTo("compose")}
            >
              Compose
            </Button>
          )}
          {step === "compose" && (
            <Button
              h="42px"
              px={5}
              borderRadius="full"
              backgroundImage={t.accentGradient}
              color="white"
              rightIcon={<FiArrowRight />}
              fontSize="13px"
              fontWeight="800"
              onClick={() => goTo("preview")}
            >
              Preview
            </Button>
          )}
          {step === "preview" && (
            <Button
              h="42px"
              px={5}
              borderRadius="full"
              backgroundImage={t.accentGradient}
              color="white"
              leftIcon={<FiSend />}
              fontSize="13px"
              fontWeight="800"
              isDisabled={isLoadingUsers || recipientCount < 1}
              onClick={openConfirm}
            >
              Send ({recipientCount})
            </Button>
          )}
        </Flex>
      </Box>

      {/* Company Picker Sheet */}
      <MobileBottomSheetModal
        isOpen={companySheet.isOpen}
        onClose={companySheet.onClose}
        title="Target Company"
        subtitle="Select which tenant receives this broadcast"
      >
        <MobileListGroup>
          {companyOptions.map((c: any) => {
            const active = c._id === selectedCompanyId;
            return (
              <MobileListRow
                key={c._id}
                leading={<PrivateAvatar size="sm" name={c.company_name} src={c?.logo?.url || undefined} borderRadius="12px" bg={t.accentSoftBg} color={t.accentSoftText} />}
                title={c.company_name || c.name}
                subtitle={c.companyEmail || `#${c.companyCode || "—"}`}
                trailing={active ? <Icon as={FiCheck} color={t.accent} boxSize="18px" /> : undefined}
                onClick={() => {
                  setSelectedCompanyId(c._id);
                  companySheet.onClose();
                }}
              />
            );
          })}
        </MobileListGroup>
      </MobileBottomSheetModal>

      {/* Filters Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={filterSheet.isOpen}
        onClose={filterSheet.onClose}
        title="Filter Recipients"
        subtitle="Narrow audience by role, team, or status"
        footer={
          <Flex gap={3}>
            <Button flex={1} h="44px" borderRadius="14px" variant="outline" onClick={resetFilters}>
              Reset
            </Button>
            <Button
              flex={1.4}
              h="44px"
              borderRadius="14px"
              backgroundImage={t.accentGradient}
              color="white"
              fontWeight="700"
              onClick={filterSheet.onClose}
            >
              Apply ({filteredUsers.length})
            </Button>
          </Flex>
        }
      >
        <VStack align="stretch" spacing={3.5}>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Role</FormLabel>
            <AppSelect value={filters.role} onChange={(e) => updateFilter("role", e.target.value)}>
              <option value="">All roles</option>
              {(filterOptions.roles || []).map((r: string) => (
                <option key={r} value={r}>{formatRoleLabel(r)}</option>
              ))}
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Department</FormLabel>
            <AppSelect value={filters.department} onChange={(e) => updateFilter("department", e.target.value)}>
              <option value="">All departments</option>
              {(filterOptions.departments || []).map((d: string) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Manager</FormLabel>
            <AppSelect value={filters.manager} onChange={(e) => updateFilter("manager", e.target.value)}>
              <option value="">Any manager</option>
              {(filterOptions.managers || []).map((m: any) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Account Status</FormLabel>
            <AppSelect value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </AppSelect>
          </FormControl>
        </VStack>
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileNotificationsScreen;
