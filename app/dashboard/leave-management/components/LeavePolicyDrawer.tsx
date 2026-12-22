"use client";
import { policyDateValue, todayPolicyDate as localDateValue } from "@/app/config/utils/policyDates";

import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Link,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Tooltip,
  useToast,
} from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import {
  approvalWorkflowSupportsRequestType,
  LeaveCreditComponent,
  LeavePolicyRule,
  LeaveTypeItem,
  PolicyVersion,
  WorkforcePolicyItem,
  workforcePolicyStore,
} from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { leavePolicyFieldErrors, leavePolicyRuleFieldErrors } from "./leaveFormValidation";
import { APPROVAL_FLOWS_URL, isApprovalWorkflowSetupError, requiredLeaveApprovalFlows } from "./leaveApprovalSetup";

type EditorMode = "create" | "edit_draft" | "new_version";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  companyId: string;
  mode: EditorMode;
  resource?: WorkforcePolicyItem | null;
  version?: PolicyVersion | null;
  leaveTypes: LeaveTypeItem[];
  onSaved: () => Promise<void> | void;
  onPublished?: (policyId: string) => void;
};

function calculateAccrualAmount(
  annualEntitlement: number,
  frequency: LeavePolicyRule["accrualFrequency"]
) {
  const periods = frequency === "monthly" ? 12 : frequency === "quarterly" ? 4 : 1;
  if (frequency === "none" || annualEntitlement <= 0) return 0;
  return Math.round((annualEntitlement / periods) * 10000) / 10000;
}

function createCreditComponentId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `credit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function scheduledAnnualCredit(components: LeaveCreditComponent[]) {
  return Math.round(
    (components.reduce((total, component) => {
      const periods = component.frequency === "monthly" ? 12 : component.frequency === "quarterly" ? 4 : 1;
      return total + component.amount * periods;
    }, 0) + Number.EPSILON) * 10000
  ) / 10000;
}

function componentSummary(component: LeaveCreditComponent) {
  const amount = formatCreditNumber(component.amount);
  if (component.frequency === "monthly") return `${amount}/month`;
  if (component.frequency === "quarterly") return `${amount}/quarter`;
  return component.upfrontTiming === "first_eligibility"
    ? `${amount} once when first eligible`
    : `${amount} at leave-year start`;
}

function formatCreditNumber(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 }).format(value);
}

function leaveUnitLabel(unit: LeaveTypeItem["unit"] | undefined, value: number) {
  if (unit === "hours") return value === 1 ? "hour" : "hours";
  return value === 1 ? "day" : "days";
}

function OptionalPositiveNumberInput({
  value,
  onValueChange,
  min = 0.25,
  max,
  step = 0.25,
  placeholder,
  isDisabled = false,
  isReadOnly = false,
}: {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
}) {
  const [inputValue, setInputValue] = useState(value > 0 ? String(value) : "");

  useEffect(() => {
    setInputValue(value > 0 ? String(value) : "");
  }, [value]);

  return (
    <Input
      type="number"
      min={min}
      max={max}
      step={step}
      value={inputValue}
      placeholder={placeholder}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      onChange={(event) => {
        const nextValue = event.target.value;
        setInputValue(nextValue);
        if (!nextValue) {
          onValueChange(0);
          return;
        }
        const parsedValue = Number(nextValue);
        if (Number.isFinite(parsedValue) && parsedValue >= 0) onValueChange(parsedValue);
      }}
      onBlur={() => {
        const parsedValue = Number(inputValue);
        if (!inputValue || !Number.isFinite(parsedValue) || parsedValue <= 0) {
          setInputValue("");
          onValueChange(0);
          return;
        }
        setInputValue(String(parsedValue));
      }}
    />
  );
}

function accrualSummary(rule: LeavePolicyRule, leaveType?: LeaveTypeItem) {
  if (leaveType?.balanceTracked === false || rule.balanceTracked === false) {
    return "Balance is not tracked";
  }
  if (rule.entitlementMode === "earned") {
    return `Earned from off-day attendance / expires after ${rule.compOffValidityDays} days`;
  }
  if (rule.entitlementMode === "manual") {
    return "Balance is credited manually by HR";
  }
  const unit = leaveType?.unit;
  const entitlement = `${formatCreditNumber(rule.annualEntitlement)} ${leaveUnitLabel(unit, rule.annualEntitlement)}/year`;
  if (rule.creditComponents.length) {
    return `${entitlement} / ${rule.creditComponents.map(componentSummary).join(" + ")}`;
  }
  const creditAmount = calculateAccrualAmount(rule.annualEntitlement, rule.accrualFrequency);
  if (rule.accrualFrequency === "monthly") {
    return `${entitlement} / ${formatCreditNumber(creditAmount)} ${leaveUnitLabel(unit, creditAmount)}/month`;
  }
  if (rule.accrualFrequency === "quarterly") {
    return `${entitlement} / ${formatCreditNumber(creditAmount)} ${leaveUnitLabel(unit, creditAmount)}/quarter`;
  }
  if (rule.accrualFrequency === "upfront") return `${entitlement} / credited upfront`;
  return `${entitlement} / no automatic credit`;
}

function emptyRule(leaveType: LeaveTypeItem): LeavePolicyRule {
  return {
    leaveType: leaveType._id,
    leaveTypeCodeSnapshot: leaveType.code,
    leaveTypeNameSnapshot: leaveType.name,
    paid: leaveType.paid,
    balanceTracked: leaveType.balanceTracked,
    entitlementMode: leaveType.balanceTracked ? "fixed" : "untracked",
    annualEntitlement: 0,
    accrualFrequency: leaveType.balanceTracked ? "upfront" : "none",
    accrualAmount: 0,
    creditComponents: leaveType.balanceTracked
      ? [{
          componentId: createCreditComponentId(),
          frequency: "upfront",
          amount: 0,
          upfrontTiming: "leave_year_start",
          prorateOnJoining: true,
          prorateOnExit: true,
        }]
      : [],
    prorateOnJoining: true,
    prorateOnExit: true,
    carryForwardEnabled: false,
    maxCarryForward: 0,
    carryForwardExpiryMonths: 0,
    encashmentEnabled: false,
    maxEncashmentPerYear: 0,
    encashmentApprovalWorkflow: null,
    encashmentApprovalWorkflowVersion: null,
    encashmentApprovalWorkflowVersionNumber: null,
    negativeBalanceAllowed: false,
    maxNegativeBalance: 0,
    allowHalfDay: leaveType.unit === "days" && leaveType.allowHalfDay,
    minimumRequestDays:
      leaveType.unit === "hours" ? 0.25 : leaveType.allowHalfDay ? 0.5 : 1,
    maximumRequestDays: null,
    minimumNoticeDays: 0,
    documentRequiredFromUnits: null,
    documentSubmissionMode: "allow_later",
    documentDueDaysAfterLeaveEnd: 2,
    documentRequiredAfterDays: null,
    probationEligibility: "allowed",
    sandwichRuleEnabled: false,
    compOffValidityDays: 90,
    compOffFullDayMinutes: 480,
    compOffHalfDayMinutes: 240,
    requestApprovalWorkflow: null,
    requestApprovalWorkflowVersion: null,
    requestApprovalWorkflowVersionNumber: null,
    compOffClaimApprovalWorkflow: null,
    compOffClaimApprovalWorkflowVersion: null,
    compOffClaimApprovalWorkflowVersionNumber: null,
  };
}

function normalizeSourceRule(rule: any, leaveType?: LeaveTypeItem): LeavePolicyRule {
  const unit = leaveType?.unit || rule.leaveType?.unit || "days";
  const allowHalfDay = unit === "days" && (leaveType?.allowHalfDay ?? true) && (rule.allowHalfDay ?? leaveType?.allowHalfDay ?? true);
  // Only the editable copy is aligned; stored/published policy history is not rewritten.
  const minimumRequestDays = allowHalfDay ? 0.5 : Number(rule.minimumRequestDays ?? (unit === "hours" ? 0.25 : 1));
  const entitlementMode = String(
    rule.entitlementMode || (rule.balanceTracked === false ? "untracked" : "fixed")
  ) as LeavePolicyRule["entitlementMode"];
  const storedAnnualEntitlement = Number(rule.annualEntitlement || 0);
  const storedAccrualFrequency = rule.accrualFrequency || "upfront";
  const storedComponents = Array.isArray(rule.creditComponents) ? rule.creditComponents : [];
  const creditComponents: LeaveCreditComponent[] = entitlementMode !== "fixed"
    ? []
    : storedComponents.length
    ? storedComponents.map((component: any) => ({
        componentId: String(component.componentId || createCreditComponentId()),
        frequency: component.frequency || "monthly",
        amount: Number(component.amount || 0),
        upfrontTiming: component.upfrontTiming || "leave_year_start",
        prorateOnJoining: component.prorateOnJoining !== false,
        prorateOnExit: component.prorateOnExit !== false,
      }))
    : storedAccrualFrequency !== "none" && rule.balanceTracked !== false
      ? [{
          componentId: `legacy-${storedAccrualFrequency}`,
          frequency: storedAccrualFrequency,
          amount: Number(
            rule.accrualAmount || calculateAccrualAmount(storedAnnualEntitlement, storedAccrualFrequency)
          ),
          upfrontTiming: "leave_year_start",
          prorateOnJoining: rule.prorateOnJoining !== false,
          prorateOnExit: rule.prorateOnExit !== false,
        }]
      : [];
  const annualEntitlement = entitlementMode === "earned" || entitlementMode === "untracked"
    ? 0
    : creditComponents.length
    ? scheduledAnnualCredit(creditComponents)
    : storedAnnualEntitlement;
  const accrualFrequency = creditComponents.length === 1
    ? creditComponents[0].frequency
    : creditComponents.length > 1
      ? "none"
      : storedAccrualFrequency;
  return {
    ...rule,
    leaveType: String(rule.leaveType?._id || rule.leaveType || ""),
    entitlementMode,
    annualEntitlement,
    accrualFrequency,
    accrualAmount: creditComponents.length === 1
      ? creditComponents[0].amount
      : calculateAccrualAmount(annualEntitlement, accrualFrequency),
    creditComponents,
    maxCarryForward: Number(rule.maxCarryForward || 0),
    carryForwardExpiryMonths: Number(rule.carryForwardExpiryMonths || 0),
    maxEncashmentPerYear: Number(rule.maxEncashmentPerYear || 0),
    encashmentApprovalWorkflow: String(rule.encashmentApprovalWorkflow?._id || rule.encashmentApprovalWorkflow || "") || null,
    encashmentApprovalWorkflowVersion: String(rule.encashmentApprovalWorkflowVersion?._id || rule.encashmentApprovalWorkflowVersion || "") || null,
    encashmentApprovalWorkflowVersionNumber: Number(rule.encashmentApprovalWorkflowVersionNumber || 0) || null,
    maxNegativeBalance: Number(rule.maxNegativeBalance || 0),
    allowHalfDay,
    minimumRequestDays,
    maximumRequestDays: rule.maximumRequestDays ?? null,
    minimumNoticeDays: Number(rule.minimumNoticeDays || 0),
    documentRequiredFromUnits:
      rule.documentRequiredFromUnits ?? rule.documentRequiredAfterDays ?? null,
    documentSubmissionMode:
      rule.documentSubmissionMode === "with_request" ? "with_request" : "allow_later",
    documentDueDaysAfterLeaveEnd: Number(rule.documentDueDaysAfterLeaveEnd ?? 2),
    documentRequiredAfterDays: null,
    compOffValidityDays: Number(rule.compOffValidityDays || 90),
    compOffFullDayMinutes: Number(rule.compOffFullDayMinutes || 480),
    compOffHalfDayMinutes: Number(rule.compOffHalfDayMinutes || 240),
    requestApprovalWorkflow: String(rule.requestApprovalWorkflow?._id || rule.requestApprovalWorkflow || "") || null,
    requestApprovalWorkflowVersion: String(rule.requestApprovalWorkflowVersion?._id || rule.requestApprovalWorkflowVersion || "") || null,
    requestApprovalWorkflowVersionNumber: Number(rule.requestApprovalWorkflowVersionNumber || 0) || null,
    compOffClaimApprovalWorkflow: String(rule.compOffClaimApprovalWorkflow?._id || rule.compOffClaimApprovalWorkflow || "") || null,
    compOffClaimApprovalWorkflowVersion: String(rule.compOffClaimApprovalWorkflowVersion?._id || rule.compOffClaimApprovalWorkflowVersion || "") || null,
    compOffClaimApprovalWorkflowVersionNumber: Number(rule.compOffClaimApprovalWorkflowVersionNumber || 0) || null,
  };
}

export default function LeavePolicyDrawer({
  isOpen,
  onClose,
  companyId,
  mode,
  resource,
  version,
  leaveTypes,
  onSaved,
  onPublished,
}: Props) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(localDateValue());
  const [leaveYearStartMonth, setLeaveYearStartMonth] = useState("1");
  const [leaveYearStartDay, setLeaveYearStartDay] = useState("1");
  const [changeReason, setChangeReason] = useState("");
  const [rules, setRules] = useState<LeavePolicyRule[]>([]);
  const [leaveTypeToAdd, setLeaveTypeToAdd] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [refreshingWorkflows, setRefreshingWorkflows] = useState(false);
  const [workflowSetupError, setWorkflowSetupError] = useState("");
  const [workflowRefreshError, setWorkflowRefreshError] = useState("");
  const [persistedDraft, setPersistedDraft] = useState<{
    policyId: string;
    versionId: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(mode === "create" ? "" : resource?.name || "");
    setCode(mode === "create" ? "" : resource?.code || "");
    setDescription(mode === "create" ? "" : resource?.description || "");
    setEffectiveFrom(
      mode === "new_version"
        ? ""
        : policyDateValue(version?.effectiveFrom) || localDateValue()
    );
    setLeaveYearStartMonth(String(version?.leaveYearStartMonth || 1));
    setLeaveYearStartDay(String(version?.leaveYearStartDay || 1));
    setChangeReason(mode === "create" ? "Initial leave policy configuration" : "");
    // Use the leave-type snapshot when opening; refreshing options must not reset unsaved edits.
    setRules(Array.isArray(version?.rules) ? version.rules.map((rule: any) => normalizeSourceRule(rule, leaveTypes.find((item) => item._id === String(rule.leaveType?._id || rule.leaveType)))) : []);
    setLeaveTypeToAdd("");
    setWorkflowSetupError("");
    setWorkflowRefreshError("");
    setPersistedDraft(
      mode === "edit_draft" && resource?._id && version?._id
        ? { policyId: resource._id, versionId: version._id }
        : null
    );
  }, [isOpen, mode, resource, version]);

  const activeLeaveTypes = leaveTypes.filter((item) => item.status === "active");
  const leaveTypeById = new Map(leaveTypes.map((item) => [item._id, item]));
  const availableLeaveTypes = activeLeaveTypes.filter(
    (item) => !rules.some((rule) => rule.leaveType === item._id)
  );
  const leaveApprovalWorkflows = workforcePolicyStore.approvalWorkflows.filter(
    (workflow) => approvalWorkflowSupportsRequestType(workflow, "leave_request")
  );
  const compOffApprovalWorkflows = workforcePolicyStore.approvalWorkflows.filter(
    (workflow) => approvalWorkflowSupportsRequestType(workflow, "comp_off_claim")
  );
  const encashmentApprovalWorkflows = workforcePolicyStore.approvalWorkflows.filter(
    (workflow) => approvalWorkflowSupportsRequestType(workflow, "leave_encashment_request")
  );
  const missingWorkflowKinds = requiredLeaveApprovalFlows(rules).filter((kind) =>
    !(kind === "leave requests" ? leaveApprovalWorkflows : kind === "leave encashment" ? encashmentApprovalWorkflows : compOffApprovalWorkflows).length
  );
  const workflowSetupMessage = workflowSetupError || (missingWorkflowKinds.length
    ? `No active, published approval flow is available for ${missingWorkflowKinds.join(", ")}.`
    : "");

  const refreshApprovalFlows = async () => {
    setRefreshingWorkflows(true);
    setWorkflowRefreshError("");
    try {
      // Reuse the workspace refresh without closing or reinitializing the policy editor.
      await onSaved();
      setWorkflowSetupError("");
    } catch {
      setWorkflowRefreshError("Approval flows could not be refreshed. Please try again.");
    } finally { setRefreshingWorkflows(false); }
  };

  const fieldErrors = useMemo(() => leavePolicyFieldErrors({ mode, name, code, effectiveFrom, ruleCount: rules.length, changeReason }), [changeReason, code, effectiveFrom, mode, name, rules.length]);
  const ruleErrors = useMemo(() => rules.map((rule) => leavePolicyRuleFieldErrors(rule, leaveTypes.find((item) => item._id === rule.leaveType))), [leaveTypes, rules]);
  const validationError = Object.values(fieldErrors)[0] || "";
  const publishValidationError = validationError || ruleErrors.flatMap((errors) => Object.values(errors))[0] || "";

  const updateRule = (index: number, patch: Partial<LeavePolicyRule>) => {
    setRules((current) =>
      current.map((rule, ruleIndex) => (ruleIndex === index ? { ...rule, ...patch } : rule))
    );
  };

  const setApprovalWorkflow = (
    index: number,
    kind: "leave" | "comp_off" | "encashment",
    workflowId: string
  ) => {
    const options = kind === "leave"
      ? leaveApprovalWorkflows
      : kind === "comp_off"
        ? compOffApprovalWorkflows
        : encashmentApprovalWorkflows;
    const selected = options.find((workflow) => workflow._id === workflowId);
    const selectedVersion = selected?.effectivePublishedVersion || selected?.latestPublishedVersion;
    updateRule(index, kind === "leave"
      ? {
          requestApprovalWorkflow: selected?._id || null,
          requestApprovalWorkflowVersion: selectedVersion?._id || null,
          requestApprovalWorkflowVersionNumber: selectedVersion?.versionNumber || null,
        }
      : kind === "comp_off"
        ? {
            compOffClaimApprovalWorkflow: selected?._id || null,
            compOffClaimApprovalWorkflowVersion: selectedVersion?._id || null,
            compOffClaimApprovalWorkflowVersionNumber: selectedVersion?.versionNumber || null,
          }
        : {
            encashmentApprovalWorkflow: selected?._id || null,
            encashmentApprovalWorkflowVersion: selectedVersion?._id || null,
            encashmentApprovalWorkflowVersionNumber: selectedVersion?.versionNumber || null,
          });
  };

  const setCreditComponents = (ruleIndex: number, creditComponents: LeaveCreditComponent[]) => {
    setRules((current) =>
      current.map((rule, index) => {
        if (index !== ruleIndex) return rule;
        const annualEntitlement = creditComponents.length
          ? scheduledAnnualCredit(creditComponents)
          : rule.annualEntitlement;
        const accrualFrequency = creditComponents.length === 1
          ? creditComponents[0].frequency
          : "none";
        return {
          ...rule,
          annualEntitlement,
          accrualFrequency,
          accrualAmount: creditComponents.length === 1 ? creditComponents[0].amount : 0,
          creditComponents,
        };
      })
    );
  };

  const addCreditComponent = (ruleIndex: number) => {
    const rule = rules[ruleIndex];
    if (!rule || rule.creditComponents.length >= 20) return;
    setCreditComponents(ruleIndex, [
      ...rule.creditComponents,
      {
        componentId: createCreditComponentId(),
        frequency: "monthly",
        amount: 0,
        upfrontTiming: "leave_year_start",
        prorateOnJoining: true,
        prorateOnExit: true,
      },
    ]);
  };

  const updateCreditComponent = (
    ruleIndex: number,
    componentIndex: number,
    patch: Partial<LeaveCreditComponent>
  ) => {
    const rule = rules[ruleIndex];
    if (!rule) return;
    setCreditComponents(
      ruleIndex,
      rule.creditComponents.map((component, index) =>
        index === componentIndex ? { ...component, ...patch } : component
      )
    );
  };

  const addLeaveType = () => {
    const leaveType = leaveTypeById.get(leaveTypeToAdd);
    if (!leaveType) return;
    setRules((current) => [...current, emptyRule(leaveType)]);
    setLeaveTypeToAdd("");
  };

  const buildPayload = () => ({
    companyId,
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    effectiveFrom,
    leaveYearStartMonth: Number(leaveYearStartMonth),
    leaveYearStartDay: Number(leaveYearStartDay),
    changeReason: changeReason.trim(),
    rules: rules.map(({ accrualAmount: _derivedAccrualAmount, ...rule }) => rule),
  });

  const persistDraft = async () => {
    const payload = buildPayload();
    if (persistedDraft) {
      await workforcePolicyStore.updateLeavePolicyDraft(
        persistedDraft.policyId,
        persistedDraft.versionId,
        payload
      );
      return persistedDraft;
    }
    if (mode === "create") {
      const response = await workforcePolicyStore.createLeavePolicy(payload);
      const createdDraft = {
        policyId: String(response?.data?.policy?._id || ""),
        versionId: String(response?.data?.version?._id || ""),
      };
      setPersistedDraft(createdDraft);
      return createdDraft;
    }
    if (!resource?._id) throw new Error("Leave policy is missing");
    if (mode === "edit_draft") throw new Error("Leave policy draft is missing");
    const response = await workforcePolicyStore.createLeavePolicyVersion(resource._id, payload);
    const createdDraft = {
      policyId: resource._id,
      versionId: String(response?.data?._id || response?.data?.version?._id || ""),
    };
    setPersistedDraft(createdDraft);
    return createdDraft;
  };

  const saveDraft = async () => {
    if (validationError) {
      toast({ title: validationError, status: "warning", duration: 3500 });
      return;
    }
    try {
      await persistDraft();
      await onSaved();
      toast({ title: "Leave policy draft saved", status: "success" });
      onClose();
    } catch (error: any) {
      toast({ title: error?.message || "Could not save leave policy", status: "error", duration: 5000 });
    }
  };

  const publish = async () => {
    if (publishValidationError) {
      toast({ title: publishValidationError, status: "warning", duration: 3500 });
      return;
    }
    setPublishing(true);
    let savedDraft: { policyId: string; versionId: string } | null = null;
    try {
      savedDraft = await persistDraft();
      const { policyId, versionId } = savedDraft;
      if (!policyId || !versionId) throw new Error("Created policy identifiers are missing");
      await workforcePolicyStore.publishLeavePolicyVersion(policyId, versionId, {
        companyId,
        effectiveFrom,
        changeReason: changeReason.trim(),
      });
      await onSaved();
      toast({ title: "Leave policy published", status: "success" });
      onClose();
      if (mode !== "new_version" && !resource?.assignmentCount) onPublished?.(policyId);
    } catch (error: any) {
      await Promise.resolve(onSaved()).catch(() => undefined);
      if (isApprovalWorkflowSetupError(String(error?.message || ""))) {
        const target = / for (.+)$/.exec(String(error?.message || ""))?.[1];
        const message = `The approval flow${target ? ` for ${target}` : ""} is missing, inactive, or not published for the policy's Effective from date. Configure an active flow for the required request type, then refresh and select it below. Your policy draft has not been published.`;
        setWorkflowSetupError(message);
        toast({
          title: "Approval flow setup needs attention",
          description: <Box><Text>{message}</Text><Link href={APPROVAL_FLOWS_URL} isExternal textDecoration="underline">Configure approval flows</Link></Box>,
          status: "error", duration: 10000, isClosable: true,
        });
        return;
      }
      if (!savedDraft && /existing draft/i.test(String(error?.message || ""))) {
        onClose();
      }
      toast({ title: error?.message || "Could not publish leave policy", status: "error", duration: 5000 });
    } finally {
      setPublishing(false);
    }
  };

  const title = mode === "create" ? "Create leave policy" : mode === "new_version" ? "Create policy version" : "Edit leave policy draft";
  const { drawerPlacement, drawerContentProps, sheetBodyProps } = useMobileBottomSheet();

  return (
    <Drawer isOpen={isOpen} placement={drawerPlacement} onClose={onClose} size="xl">
      <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
      <DrawerContent {...drawerContentProps}>
        <MobileSheetHandle />
        <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
        <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>
          <Text fontSize="lg" fontWeight="800">{title}</Text>
          <Text mt={1} fontSize="sm" fontWeight="400" color="gray.500">
            Published versions are immutable and remain available for historical leave calculations.
          </Text>
        </DrawerHeader>
        <DrawerBody py={5} {...sheetBodyProps}>
          <Stack spacing={6}>
            {workflowSetupMessage ? (
              <Alert status="warning" borderRadius="md" alignItems="flex-start">
                <AlertIcon />
                <Box minW={0}>
                  <Text fontWeight="700">Approval flow setup needs attention</Text>
                  <AlertDescription>{workflowSetupMessage}</AlertDescription>
                  <Text mt={2} fontSize="sm">The flow must support the request type and be effective on the policy's Effective from date. Save a draft to continue configuring it later.</Text>
                  <HStack mt={3} spacing={3} flexWrap="wrap">
                    <Link href={APPROVAL_FLOWS_URL} isExternal textDecoration="underline" fontWeight="600">Configure approval flows</Link>
                    <Button size="sm" variant="outline" onClick={refreshApprovalFlows} isLoading={refreshingWorkflows}>Refresh approval flows</Button>
                  </HStack>
                  {workflowRefreshError ? <Text mt={2} color="red.600" role="alert">{workflowRefreshError}</Text> : null}
                </Box>
              </Alert>
            ) : null}
            {mode !== "create" ? (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>{resource?.name} ({resource?.code})</AlertDescription>
              </Alert>
            ) : (
              <>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <FormControl isRequired isInvalid={Boolean(fieldErrors.name)}>
                    <FormLabel fontSize="sm">Policy name</FormLabel>
                    <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="India Standard Leave Policy" />
                    <FormErrorMessage>{fieldErrors.name}</FormErrorMessage>
                  </FormControl>
                  <FormControl isRequired isInvalid={Boolean(fieldErrors.code)}>
                    <FormLabel fontSize="sm">Policy code</FormLabel>
                    <Input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="IND-LEAVE" />
                    <FormErrorMessage>{fieldErrors.code}</FormErrorMessage>
                  </FormControl>
                </SimpleGrid>
                <FormControl>
                  <FormLabel fontSize="sm">Description</FormLabel>
                  <Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} />
                </FormControl>
              </>
            )}

            <Box>
              <Text fontWeight="800">Effective period</Text>
              <SimpleGrid mt={3} columns={{ base: 1, md: 3 }} spacing={4}>
                <FormControl isRequired isInvalid={Boolean(fieldErrors.effectiveFrom)}>
                  <FormLabel fontSize="sm">Effective from</FormLabel>
                  <Input type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} />
                  <FormErrorMessage>{fieldErrors.effectiveFrom}</FormErrorMessage>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Leave year starts in</FormLabel>
                  <Select value={leaveYearStartMonth} onChange={(event) => setLeaveYearStartMonth(event.target.value)}>
                    {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((month, index) => (
                      <option key={month} value={index + 1}>{month}</option>
                    ))}
                  </Select>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Start day</FormLabel>
                  <Input type="number" min={1} max={31} value={leaveYearStartDay} onChange={(event) => setLeaveYearStartDay(event.target.value)} />
                </FormControl>
              </SimpleGrid>
            </Box>

            <Divider />

            <Box>
              <Flex direction={{ base: "column", sm: "row" }} justify="space-between" gap={3} align={{ sm: "end" }}>
                <Box>
                  <Text fontWeight="800">Leave allowances and rules</Text>
                  <Text mt={1} fontSize="sm" color="gray.500">Add each leave type once, then configure how it is credited and requested.</Text>
                </Box>
                <FormControl isRequired isInvalid={Boolean(fieldErrors.rules)} minW={0} maxW={{ sm: "320px" }}>
                  <FormLabel fontSize="sm">Leave type</FormLabel>
                  <HStack>
                    <Select size="sm" value={leaveTypeToAdd} onChange={(event) => setLeaveTypeToAdd(event.target.value)} placeholder="Select leave type" minW={0}>
                      {availableLeaveTypes.map((item) => <option key={item._id} value={item._id}>{item.name} ({item.code})</option>)}
                    </Select>
                    <Button size="sm" leftIcon={<FiPlus />} onClick={addLeaveType} isDisabled={!leaveTypeToAdd}>Add</Button>
                  </HStack>
                  <FormErrorMessage>{fieldErrors.rules}</FormErrorMessage>
                </FormControl>
              </Flex>

              {rules.length === 0 ? (
                <Box mt={4} borderWidth="1px" borderStyle="dashed" borderRadius="md" py={8} textAlign="center">
                  <Text color="gray.500">Add a leave type to configure its allowance.</Text>
                </Box>
              ) : (
                <Accordion mt={4} allowMultiple defaultIndex={[0]}>
                  {rules.map((rule, index) => {
                    const leaveType = leaveTypeById.get(rule.leaveType);
                    const balanceTracked = leaveType?.balanceTracked ?? rule.balanceTracked !== false;
                    const ruleUnit = leaveType?.unit === "hours" ? "hours" : "days";
                    const requestStep = ruleUnit === "hours" ? 0.25 : rule.allowHalfDay ? 0.5 : 1;
                    const errors = ruleErrors[index];
                    return (
                      <AccordionItem key={rule.leaveType} borderWidth="1px" borderRadius="md" mb={3} overflow="hidden">
                        <AccordionButton py={3}>
                          <Box flex="1" minW={0} textAlign="left">
                            <Text fontWeight="800">{leaveType?.name || rule.leaveTypeNameSnapshot} ({leaveType?.code || rule.leaveTypeCodeSnapshot})</Text>
                            {Object.keys(errors).length ? <Badge colorScheme="red">{Object.keys(errors).length} {Object.keys(errors).length === 1 ? "issue" : "issues"}</Badge> : null}
                            <Text fontSize="xs" color="gray.500">{accrualSummary(rule, leaveType)}</Text>
                          </Box>
                          <Button as="span" size="xs" variant="ghost" colorScheme="red" mr={2} aria-label="Remove leave type" onClick={(event) => { event.stopPropagation(); setRules((current) => current.filter((_, ruleIndex) => ruleIndex !== index)); }}>
                            <FiTrash2 />
                          </Button>
                          <AccordionIcon />
                        </AccordionButton>
                        <AccordionPanel borderTopWidth="1px" py={5}>
                          <Stack spacing={5}>
                            {balanceTracked ? (
                              <FormControl maxW={{ md: "360px" }}>
                                <FormLabel fontSize="sm">How employees receive this balance</FormLabel>
                                <Select
                                  value={rule.entitlementMode}
                                  onChange={(event) => {
                                    const entitlementMode = event.target.value as LeavePolicyRule["entitlementMode"];
                                    updateRule(index, entitlementMode === "fixed"
                                      ? {
                                          entitlementMode,
                                          annualEntitlement: 0,
                                          accrualFrequency: "upfront",
                                          creditComponents: [{
                                            componentId: createCreditComponentId(),
                                            frequency: "upfront",
                                            amount: 0,
                                            upfrontTiming: "leave_year_start",
                                            prorateOnJoining: true,
                                            prorateOnExit: true,
                                          }],
                                        }
                                      : {
                                          entitlementMode,
                                          annualEntitlement: 0,
                                          accrualFrequency: "none",
                                          accrualAmount: 0,
                                          creditComponents: [],
                                          carryForwardEnabled: false,
                                          encashmentEnabled: false,
                                          negativeBalanceAllowed: false,
                                        });
                                  }}
                                >
                                  <option value="fixed">Automatic annual allowance</option>
                                  <option value="earned">Earned comp-off from attendance</option>
                                  <option value="manual">Credited manually by HR</option>
                                </Select>
                                <Text mt={1} fontSize="xs" color="gray.500">
                                  Comp-off credits are created only after eligible off-day work is approved.
                                </Text>
                              </FormControl>
                            ) : null}

                            {balanceTracked && rule.entitlementMode === "fixed" ? (
                              <Stack spacing={4}>
                                <FormControl maxW={{ md: "280px" }} isInvalid={Boolean(errors.annualEntitlement)}>
                                  <FormLabel fontSize="sm">
                                    {rule.creditComponents.length ? "Scheduled annual credit" : "Annual allowance"} ({ruleUnit})
                                  </FormLabel>
                                  {rule.creditComponents.length ? (
                                    <Input
                                      isReadOnly
                                      variant="filled"
                                      value={formatCreditNumber(rule.annualEntitlement)}
                                    />
                                  ) : (
                                    <OptionalPositiveNumberInput
                                      value={rule.annualEntitlement}
                                      placeholder="e.g. 12"
                                      onValueChange={(annualEntitlement) => updateRule(index, {
                                        annualEntitlement,
                                        accrualFrequency: "none",
                                        accrualAmount: 0,
                                      })}
                                    />
                                  )}
                                  <FormErrorMessage>{errors.annualEntitlement}</FormErrorMessage>
                                  <Text mt={1} fontSize="xs" color="gray.500">
                                    {rule.creditComponents.length
                                      ? "Calculated from all automatic credits below."
                                      : "No automatic credits. HR posts opening balances and adjustments manually."}
                                  </Text>
                                </FormControl>

                                <Box>
                                  <Flex justify="space-between" align="center" gap={3} mb={3}>
                                    <Box>
                                      <Text fontSize="sm" fontWeight="700">Automatic credit schedule</Text>
                                      <Text fontSize="xs" color="gray.500">Combine upfront, monthly, or quarterly credits.</Text>
                                    </Box>
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      leftIcon={<FiPlus />}
                                      onClick={() => addCreditComponent(index)}
                                      isDisabled={rule.creditComponents.length >= 20}
                                    >
                                      Add credit
                                    </Button>
                                  </Flex>

                                  {rule.creditComponents.length === 0 ? (
                                    <Box borderWidth="1px" borderStyle="dashed" borderRadius="md" p={4}>
                                      <Text fontSize="sm" color="gray.500">Automatic credit is disabled for this leave type.</Text>
                                    </Box>
                                  ) : (
                                    <Stack spacing={3}>
                                      {rule.creditComponents.map((component, componentIndex) => (
                                        <Box key={component.componentId} borderWidth="1px" borderRadius="md" p={3}>
                                          <Flex justify="space-between" align="start" gap={3}>
                                            <SimpleGrid
                                              flex="1"
                                              columns={{ base: 1, md: component.frequency === "upfront" ? 3 : 2 }}
                                              spacing={3}
                                            >
                                              <FormControl>
                                                <FormLabel mb={1} fontSize="xs">Credit frequency</FormLabel>
                                                <Select
                                                  size="sm"
                                                  value={component.frequency}
                                                  onChange={(event) => {
                                                    const frequency = event.target.value as LeaveCreditComponent["frequency"];
                                                    updateCreditComponent(index, componentIndex, {
                                                      componentId: component.componentId.startsWith("legacy-")
                                                        ? createCreditComponentId()
                                                        : component.componentId,
                                                      frequency,
                                                      upfrontTiming: "leave_year_start",
                                                    });
                                                  }}
                                                >
                                                  <option value="upfront">Upfront</option>
                                                  <option value="monthly">Monthly</option>
                                                  <option value="quarterly">Quarterly</option>
                                                </Select>
                                              </FormControl>
                                              <FormControl isRequired isInvalid={Boolean(errors[`creditComponents.${componentIndex}.amount`])}>
                                                <FormLabel mb={1} fontSize="xs">
                                                  {component.frequency === "monthly"
                                                    ? `Amount each month (${ruleUnit})`
                                                    : component.frequency === "quarterly"
                                                      ? `Amount each quarter (${ruleUnit})`
                                                      : `Amount credited (${ruleUnit})`}
                                                </FormLabel>
                                                <OptionalPositiveNumberInput
                                                  min={0.0001}
                                                  step={0.0001}
                                                  value={component.amount}
                                                  onValueChange={(amount) => updateCreditComponent(index, componentIndex, { amount })}
                                                  placeholder={component.frequency === "monthly" ? "e.g. 0.25" : "e.g. 10"}
                                                />
                                                <FormErrorMessage>{errors[`creditComponents.${componentIndex}.amount`]}</FormErrorMessage>
                                              </FormControl>
                                              {component.frequency === "upfront" ? (
                                                <FormControl>
                                                  <FormLabel mb={1} fontSize="xs">When to credit</FormLabel>
                                                  <Select
                                                    size="sm"
                                                    value={component.upfrontTiming}
                                                    onChange={(event) => updateCreditComponent(index, componentIndex, {
                                                      upfrontTiming: event.target.value as LeaveCreditComponent["upfrontTiming"],
                                                    })}
                                                  >
                                                    <option value="leave_year_start">At each leave-year start</option>
                                                    <option value="first_eligibility">Once, when first eligible</option>
                                                  </Select>
                                                </FormControl>
                                              ) : null}
                                            </SimpleGrid>
                                            <Button
                                              size="xs"
                                              variant="ghost"
                                              colorScheme="red"
                                              aria-label="Remove automatic credit"
                                              onClick={() => setCreditComponents(
                                                index,
                                                rule.creditComponents.filter((_, itemIndex) => itemIndex !== componentIndex)
                                              )}
                                            >
                                              <FiTrash2 />
                                            </Button>
                                          </Flex>
                                          <HStack mt={3} spacing={5} align="start" flexWrap="wrap">
                                            <Checkbox
                                              size="sm"
                                              isChecked={component.prorateOnJoining}
                                              onChange={(event) => updateCreditComponent(index, componentIndex, {
                                                prorateOnJoining: event.target.checked,
                                              })}
                                            >
                                              Prorate the joining period
                                            </Checkbox>
                                            <Checkbox
                                              size="sm"
                                              isChecked={component.prorateOnExit}
                                              onChange={(event) => updateCreditComponent(index, componentIndex, {
                                                prorateOnExit: event.target.checked,
                                              })}
                                            >
                                              Prorate the exit period
                                            </Checkbox>
                                          </HStack>
                                        </Box>
                                      ))}
                                    </Stack>
                                  )}
                                </Box>
                              </Stack>
                            ) : balanceTracked && rule.entitlementMode === "earned" ? (
                              <Box borderWidth="1px" borderRadius="md" p={4}>
                                <Text fontSize="sm" fontWeight="700">Comp-off earning rules</Text>
                                <Text mt={1} fontSize="xs" color="gray.500">
                                  Employees claim credit after completing attendance on a weekly off or mandatory holiday.
                                </Text>
                                <SimpleGrid mt={4} columns={{ base: 1, md: 3 }} spacing={4}>
                                  <FormControl isRequired isInvalid={Boolean(errors.compOffValidityDays)}>
                                    <FormLabel fontSize="sm">Credit valid for (days)</FormLabel>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={730}
                                      value={rule.compOffValidityDays}
                                      onChange={(event) => updateRule(index, { compOffValidityDays: Number(event.target.value || 0) })}
                                    />
                                    <FormErrorMessage>{errors.compOffValidityDays}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">Also expires at the leave-year end, whichever comes first.</Text>
                                  </FormControl>
                                  <FormControl isRequired isInvalid={Boolean(errors.compOffFullDayMinutes)}>
                                    <FormLabel fontSize="sm">Full-day credit after (minutes)</FormLabel>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={1440}
                                      value={rule.compOffFullDayMinutes}
                                      onChange={(event) => updateRule(index, { compOffFullDayMinutes: Number(event.target.value || 0) })}
                                    />
                                    <FormErrorMessage>{errors.compOffFullDayMinutes}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">Example: 480 minutes gives 1 day.</Text>
                                  </FormControl>
                                  <FormControl isRequired isInvalid={Boolean(errors.compOffHalfDayMinutes)}>
                                    <FormLabel fontSize="sm">Half-day credit after (minutes)</FormLabel>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={1440}
                                      value={rule.compOffHalfDayMinutes}
                                      onChange={(event) => updateRule(index, { compOffHalfDayMinutes: Number(event.target.value || 0) })}
                                    />
                                    <FormErrorMessage>{errors.compOffHalfDayMinutes}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">Example: 240 minutes gives 0.5 day.</Text>
                                  </FormControl>
                                </SimpleGrid>
                              </Box>
                            ) : balanceTracked && rule.entitlementMode === "manual" ? (
                              <Alert status="info" borderRadius="md">
                                <AlertIcon />
                                <AlertDescription>HR must post opening balances or manual adjustments. No automatic credits are created.</AlertDescription>
                              </Alert>
                            ) : (
                              <Alert status="info" borderRadius="md">
                                <AlertIcon />
                                <AlertDescription>This leave type does not track a balance or automatic credits.</AlertDescription>
                              </Alert>
                            )}

                            <Box borderWidth="1px" borderRadius="md" p={4}>
                              <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                                <Text fontSize="sm" fontWeight="700">Approval workflows</Text>
                                {!workflowSetupMessage ? <HStack spacing={3} flexWrap="wrap"><Link href={APPROVAL_FLOWS_URL} isExternal textDecoration="underline" fontSize="sm">Configure approval flows</Link><Button size="xs" variant="outline" onClick={refreshApprovalFlows} isLoading={refreshingWorkflows}>Refresh approval flows</Button></HStack> : null}
                              </Flex>
                              {!workflowSetupMessage && workflowRefreshError ? <Text mt={2} color="red.600" role="alert">{workflowRefreshError}</Text> : null}
                              <Text mt={1} fontSize="xs" color="gray.500">
                                Published workflow versions are snapshotted when a request is submitted.
                              </Text>
                              <SimpleGrid mt={4} columns={{ base: 1, md: rule.entitlementMode === "earned" || rule.encashmentEnabled ? 2 : 1 }} spacing={4}>
                                <FormControl isRequired isInvalid={Boolean(errors.requestApprovalWorkflow)}>
                                  <FormLabel fontSize="sm">Leave request approval</FormLabel>
                                  <Select
                                    value={rule.requestApprovalWorkflow || ""}
                                    placeholder="Select published workflow"
                                    onChange={(event) => setApprovalWorkflow(index, "leave", event.target.value)}
                                  >
                                    {leaveApprovalWorkflows.map((workflow) => (
                                      <option key={workflow._id} value={workflow._id}>
                                        {workflow.name} (current v{(workflow.effectivePublishedVersion || workflow.latestPublishedVersion)!.versionNumber})
                                      </option>
                                    ))}
                                  </Select>
                                  <FormErrorMessage>{errors.requestApprovalWorkflow}</FormErrorMessage>
                                  <Text mt={1} fontSize="xs" color="gray.500">Used when an employee applies for this leave type.</Text>
                                </FormControl>
                                {rule.entitlementMode === "earned" ? (
                                  <FormControl isRequired isInvalid={Boolean(errors.compOffClaimApprovalWorkflow)}>
                                    <FormLabel fontSize="sm">Comp-off earning claim approval</FormLabel>
                                    <Select
                                      value={rule.compOffClaimApprovalWorkflow || ""}
                                      placeholder="Select published workflow"
                                      onChange={(event) => setApprovalWorkflow(index, "comp_off", event.target.value)}
                                    >
                                      {compOffApprovalWorkflows.map((workflow) => (
                                        <option key={workflow._id} value={workflow._id}>
                                          {workflow.name} (current v{(workflow.effectivePublishedVersion || workflow.latestPublishedVersion)!.versionNumber})
                                        </option>
                                      ))}
                                    </Select>
                                    <FormErrorMessage>{errors.compOffClaimApprovalWorkflow}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">Used before earned comp-off is credited to the balance ledger.</Text>
                                  </FormControl>
                                ) : null}
                                {rule.encashmentEnabled ? (
                                  <FormControl isRequired isInvalid={Boolean(errors.encashmentApprovalWorkflow)}>
                                    <FormLabel fontSize="sm">Leave encashment approval</FormLabel>
                                    <Select
                                      value={rule.encashmentApprovalWorkflow || ""}
                                      placeholder="Select published workflow"
                                      onChange={(event) => setApprovalWorkflow(index, "encashment", event.target.value)}
                                    >
                                      {encashmentApprovalWorkflows.map((workflow) => (
                                        <option key={workflow._id} value={workflow._id}>
                                          {workflow.name} (current v{(workflow.effectivePublishedVersion || workflow.latestPublishedVersion)!.versionNumber})
                                        </option>
                                      ))}
                                    </Select>
                                    <FormErrorMessage>{errors.encashmentApprovalWorkflow}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">Used before leave units are converted into a payable encashment.</Text>
                                  </FormControl>
                                ) : null}
                              </SimpleGrid>
                            </Box>

                            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                              <FormControl isRequired isInvalid={Boolean(errors.minimumRequestDays)}>
                                <FormLabel fontSize="sm">Minimum leave per request ({ruleUnit})</FormLabel>
                                <OptionalPositiveNumberInput
                                  min={requestStep}
                                  step={requestStep}
                                  value={rule.minimumRequestDays}
                                  isReadOnly={ruleUnit === "days" && rule.allowHalfDay}
                                  onValueChange={(value) => updateRule(index, { minimumRequestDays: value })}
                                  placeholder={ruleUnit === "hours" ? "e.g. 1" : rule.allowHalfDay ? "0.5" : "1"}
                                />
                                <FormErrorMessage>{errors.minimumRequestDays}</FormErrorMessage>
                                <Text mt={1} fontSize="xs" color="gray.500">
                                  {ruleUnit === "hours"
                                    ? "Smallest request allowed, in 15-minute increments."
                                    : rule.allowHalfDay
                                      ? "Half-day requests are allowed, so the minimum is 0.5 day."
                                      : "Half-day requests are disabled, so use whole days."}
                                </Text>
                              </FormControl>
                              <FormControl isInvalid={Boolean(errors.maximumRequestDays)}>
                                <FormLabel fontSize="sm">Maximum leave per request ({ruleUnit})</FormLabel>
                                <OptionalPositiveNumberInput
                                  min={requestStep}
                                  step={requestStep}
                                  value={rule.maximumRequestDays || 0}
                                  onValueChange={(value) => updateRule(index, { maximumRequestDays: value > 0 ? value : null })}
                                  placeholder="No limit"
                                />
                                <FormErrorMessage>{errors.maximumRequestDays}</FormErrorMessage>
                              </FormControl>
                              <FormControl>
                                <FormLabel fontSize="sm">Advance notice days</FormLabel>
                                <Input type="number" min={0} value={rule.minimumNoticeDays} onChange={(event) => updateRule(index, { minimumNoticeDays: Number(event.target.value || 0) })} />
                              </FormControl>
                              <FormControl>
                                <FormLabel fontSize="sm">Probation eligibility</FormLabel>
                                <Select value={rule.probationEligibility} onChange={(event) => updateRule(index, { probationEligibility: event.target.value as LeavePolicyRule["probationEligibility"] })}>
                                  <option value="allowed">Allowed</option>
                                  <option value="after_confirmation">After confirmation</option>
                                  <option value="not_allowed">Not allowed during probation</option>
                                </Select>
                              </FormControl>
                            </SimpleGrid>

                            <Box borderTopWidth="1px" pt={4}>
                              <Checkbox
                                isChecked={rule.documentRequiredFromUnits !== null && rule.documentRequiredFromUnits !== undefined}
                                onChange={(event) => updateRule(index, event.target.checked ? {
                                  documentRequiredFromUnits: leaveType?.unit === "hours" ? 1 : 2,
                                  documentSubmissionMode: "allow_later",
                                  documentDueDaysAfterLeaveEnd: 2,
                                  documentRequiredAfterDays: null,
                                } : {
                                  documentRequiredFromUnits: null,
                                  documentRequiredAfterDays: null,
                                })}
                              >
                                Require supporting document
                              </Checkbox>
                              {rule.documentRequiredFromUnits !== null && rule.documentRequiredFromUnits !== undefined ? (
                                <SimpleGrid mt={4} columns={{ base: 1, md: 3 }} spacing={4}>
                                  <FormControl isRequired isInvalid={Boolean(errors.documentRequiredFromUnits)}>
                                    <FormLabel fontSize="sm">Required from ({ruleUnit})</FormLabel>
                                    <OptionalPositiveNumberInput
                                      min={requestStep}
                                      step={requestStep}
                                      value={rule.documentRequiredFromUnits}
                                      onValueChange={(value) => updateRule(index, {
                                        documentRequiredFromUnits: value > 0 ? value : requestStep,
                                      })}
                                      placeholder={leaveType?.unit === "hours" ? "e.g. 4" : "e.g. 2"}
                                    />
                                    <FormErrorMessage>{errors.documentRequiredFromUnits}</FormErrorMessage>
                                    <Text mt={1} fontSize="xs" color="gray.500">
                                      Required when charged leave is this amount or more.
                                    </Text>
                                  </FormControl>
                                  <FormControl isRequired>
                                    <FormLabel fontSize="sm">When must it be submitted?</FormLabel>
                                    <Select
                                      value={rule.documentSubmissionMode}
                                      onChange={(event) => updateRule(index, {
                                        documentSubmissionMode: event.target.value as LeavePolicyRule["documentSubmissionMode"],
                                      })}
                                    >
                                      <option value="allow_later">Employee can upload later</option>
                                      <option value="with_request">Required with request</option>
                                    </Select>
                                  </FormControl>
                                  {rule.documentSubmissionMode === "allow_later" ? (
                                    <FormControl isRequired isInvalid={Boolean(errors.documentDueDaysAfterLeaveEnd)}>
                                      <FormLabel fontSize="sm">Due after leave ends (days)</FormLabel>
                                      <Input
                                        type="number"
                                        min={0}
                                        max={365}
                                        step={1}
                                        value={rule.documentDueDaysAfterLeaveEnd}
                                        onChange={(event) => updateRule(index, {
                                          documentDueDaysAfterLeaveEnd: Math.max(0, Number(event.target.value || 0)),
                                        })}
                                      />
                                      <FormErrorMessage>{errors.documentDueDaysAfterLeaveEnd}</FormErrorMessage>
                                      <Text mt={1} fontSize="xs" color="gray.500">
                                        Use 0 when the document is due on the leave end date.
                                      </Text>
                                    </FormControl>
                                  ) : null}
                                </SimpleGrid>
                              ) : null}
                            </Box>

                            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                              <Checkbox
                                isChecked={rule.allowHalfDay}
                                isDisabled={leaveType?.unit !== "days" || !leaveType?.allowHalfDay}
                                onChange={(event) => {
                                  const allowHalfDay = event.target.checked;
                                  updateRule(index, {
                                    allowHalfDay,
                                    minimumRequestDays: allowHalfDay
                                      ? 0.5
                                      : Math.max(1, Math.ceil(rule.minimumRequestDays)),
                                    maximumRequestDays:
                                      rule.maximumRequestDays === null || rule.maximumRequestDays === undefined
                                        ? null
                                        : allowHalfDay
                                          ? Math.ceil(rule.maximumRequestDays * 2) / 2
                                          : Math.ceil(rule.maximumRequestDays),
                                  });
                                }}
                              >
                                Allow half day
                              </Checkbox>
                              <Checkbox isChecked={rule.sandwichRuleEnabled} onChange={(event) => updateRule(index, { sandwichRuleEnabled: event.target.checked })}>Count sandwich days</Checkbox>
                            </SimpleGrid>

                            {balanceTracked && rule.entitlementMode === "fixed" ? (
                              <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                                <Box borderWidth="1px" borderRadius="md" p={3}>
                                  <Checkbox isChecked={rule.carryForwardEnabled} onChange={(event) => updateRule(index, { carryForwardEnabled: event.target.checked })}>Carry forward unused balance</Checkbox>
                                  {rule.carryForwardEnabled ? (
                                    <Stack mt={4} spacing={4}>
                                      <FormControl isRequired isInvalid={Boolean(errors.maxCarryForward)}>
                                        <FormLabel mb={1} fontSize="xs">Maximum carry-forward ({ruleUnit})</FormLabel>
                                        <OptionalPositiveNumberInput
                                          value={rule.maxCarryForward}
                                          onValueChange={(value) => updateRule(index, { maxCarryForward: value })}
                                          placeholder="e.g. 5"
                                        />
                                        <FormErrorMessage>{errors.maxCarryForward}</FormErrorMessage>
                                        <Text mt={1} fontSize="xs" color="gray.500">Largest unused balance moved into the next leave year.</Text>
                                      </FormControl>
                                      <FormControl>
                                        <FormLabel mb={1} fontSize="xs">Expires after (months)</FormLabel>
                                        <OptionalPositiveNumberInput
                                          min={1}
                                          max={12}
                                          step={1}
                                          value={rule.carryForwardExpiryMonths}
                                          onValueChange={(value) => updateRule(index, { carryForwardExpiryMonths: value })}
                                          placeholder="Never expires"
                                        />
                                        <Text mt={1} fontSize="xs" color="gray.500">Leave blank when the carried balance should not expire.</Text>
                                      </FormControl>
                                    </Stack>
                                  ) : null}
                                </Box>
                                <Box borderWidth="1px" borderRadius="md" p={3}>
                                  <Checkbox isChecked={rule.encashmentEnabled} isDisabled={leaveType?.paid === false} onChange={(event) => updateRule(index, { encashmentEnabled: event.target.checked })}>Allow encashment</Checkbox>
                                  {rule.encashmentEnabled ? (
                                    <FormControl mt={4} isRequired isInvalid={Boolean(errors.maxEncashmentPerYear)}>
                                      <FormLabel mb={1} fontSize="xs">Annual encashment limit ({ruleUnit})</FormLabel>
                                      <OptionalPositiveNumberInput
                                        value={rule.maxEncashmentPerYear}
                                        onValueChange={(value) => updateRule(index, { maxEncashmentPerYear: value })}
                                        placeholder="e.g. 10"
                                      />
                                      <FormErrorMessage>{errors.maxEncashmentPerYear}</FormErrorMessage>
                                      <Text mt={1} fontSize="xs" color="gray.500">Maximum unused balance that can be converted to pay each leave year.</Text>
                                    </FormControl>
                                  ) : null}
                                </Box>
                                <Box borderWidth="1px" borderRadius="md" p={3}>
                                  <Checkbox isChecked={rule.negativeBalanceAllowed} onChange={(event) => updateRule(index, { negativeBalanceAllowed: event.target.checked })}>Allow negative balance</Checkbox>
                                  {rule.negativeBalanceAllowed ? (
                                    <FormControl mt={4} isRequired isInvalid={Boolean(errors.maxNegativeBalance)}>
                                      <FormLabel mb={1} fontSize="xs">Maximum negative balance ({ruleUnit})</FormLabel>
                                      <OptionalPositiveNumberInput
                                        value={rule.maxNegativeBalance}
                                        onValueChange={(value) => updateRule(index, { maxNegativeBalance: value })}
                                        placeholder="e.g. 2"
                                      />
                                      <FormErrorMessage>{errors.maxNegativeBalance}</FormErrorMessage>
                                      <Text mt={1} fontSize="xs" color="gray.500">
                                        {rule.maxNegativeBalance > 0
                                          ? `The employee balance may fall as low as -${formatCreditNumber(rule.maxNegativeBalance)} ${ruleUnit}.`
                                          : "Enter how far below zero the leave balance may fall."}
                                      </Text>
                                    </FormControl>
                                  ) : null}
                                </Box>
                              </SimpleGrid>
                            ) : null}
                          </Stack>
                        </AccordionPanel>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              )}
            </Box>

            <FormControl isRequired={mode === "new_version"} isInvalid={Boolean(fieldErrors.changeReason)}>
              <FormLabel fontSize="sm">Change reason</FormLabel>
              <Textarea value={changeReason} onChange={(event) => setChangeReason(event.target.value)} rows={3} placeholder="Why this configuration is being introduced or changed" />
              <FormErrorMessage>{fieldErrors.changeReason}</FormErrorMessage>
            </FormControl>
          </Stack>
        </DrawerBody>
        <DrawerFooter borderTopWidth="1px" gap={3} flexWrap="wrap">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Tooltip label={validationError} isDisabled={!validationError} shouldWrapChildren hasArrow>
            <Button variant="outline" onClick={saveDraft} isLoading={workforcePolicyStore.submitting && !publishing} isDisabled={Boolean(validationError)}>Save draft</Button>
          </Tooltip>
          <Tooltip label={publishValidationError} isDisabled={!publishValidationError} shouldWrapChildren hasArrow>
            <Button colorScheme="blue" onClick={publish} isLoading={publishing} isDisabled={Boolean(publishValidationError)}>
              {mode === "new_version" || resource?.assignmentCount ? "Publish version" : "Publish and assign"}
            </Button>
          </Tooltip>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
