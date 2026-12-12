"use client";

import axios from "axios";
import { useState } from "react";
import { Alert, AlertDescription, AlertIcon, Button, Flex, FormControl, FormLabel, Stack, Text, Textarea, useToast } from "@chakra-ui/react";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { PolicyResourceType, WorkforcePolicyItem, workforcePolicyStore } from "@/app/store/workforcePolicyStore/workforcePolicyStore";

const paths: Partial<Record<PolicyResourceType, string>> = {
  attendance_policy: "attendance", work_schedule: "work-schedules", holiday_calendar: "holiday-calendars", remote_work_policy: "remote-work-policies",
};

export default function PolicyLifecycleActions({ item, type, companyId, onChanged }: {
  item: WorkforcePolicyItem; type: PolicyResourceType; companyId: string; onChanged: () => Promise<void> | void;
}) {
  const [action, setAction] = useState<"cancel" | "archive" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast(), path = paths[type];
  const open = (value: "cancel" | "archive") => { setAction(value); setReason(""); setError(""); };
  const close = () => { if (!busy) setAction(null); };
  const save = async () => {
    if (busy || !action || reason.trim().length < 3 || reason.trim().length > 500) return;
    const suffix = action === "cancel" ? `versions/${item.draftVersion?._id}/cancel` : "archive";
    setBusy(true); setError("");
    try {
      await axios.post(`/workforce-policies/${path}/${item._id}/${suffix}`, { companyId, reason: reason.trim() });
      workforcePolicyStore.invalidateCatalogs();
      setAction(null);
      toast({ title: action === "cancel" ? "Draft discarded" : "Configuration archived", status: "success" });
      try { await onChanged(); }
      catch { toast({ title: "Change saved. Refresh the list to load the latest state.", status: "warning" }); }
    } catch (failure: any) { setError(failure?.response?.data?.message || failure?.message || "Could not update configuration"); }
    finally { setBusy(false); }
  };
  if (!path || item.status !== "active") return null;
  return <>
    {item.draftVersion ? <Button size="xs" variant="outline" colorScheme="red" onClick={() => open("cancel")}>Discard draft</Button> : null}
    <Button size="xs" variant="outline" onClick={() => open("archive")}>Archive</Button>
    <DashboardDrawer isOpen={!!action} onClose={close} titleSuffix={action === "cancel" ? "Discard draft" : "Archive configuration"} maxW={{ base: "100%", md: "580px" }} footerContent={<Flex gap={3} flexWrap="wrap"><Button onClick={close} isDisabled={busy}>Cancel</Button><Button colorScheme="red" isLoading={busy} isDisabled={reason.trim().length < 3 || reason.trim().length > 500} onClick={() => { void save(); }}>{action === "cancel" ? "Confirm discard" : "Confirm archive"}</Button></Flex>}>
      <Stack spacing={4}><Text fontWeight="700">{item.name}</Text><Text>{action === "cancel" ? `Discard draft v${item.draftVersion?.versionNumber}? Published versions and historical requests will not be deleted.` : "Archiving hides this configuration from new assignments. End active or scheduled assignments first. Existing history is retained."}</Text>
        {error ? <Alert status="error"><AlertIcon /><AlertDescription>{error}</AlertDescription></Alert> : null}
        <FormControl isRequired><FormLabel htmlFor={`lifecycle-${item._id}`}>Reason</FormLabel><Textarea id={`lifecycle-${item._id}`} value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="Reason for this change" /></FormControl>
      </Stack>
    </DashboardDrawer>
  </>;
}
