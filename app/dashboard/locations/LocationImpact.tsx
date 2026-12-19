"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertIcon, Box, Button, Link, Spinner, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { locationStore, OfficeLocationImpact } from "@/app/store/locationStore/locationStore";
import { getApiErrorMessage } from "@/app/config/utils/apiError";

export function useLocationImpact(id: string | undefined, enabled: boolean) {
  const [state, setState] = useState<{ key: string; data: OfficeLocationImpact | null; loading: boolean; error: string }>({ key: "", data: null, loading: false, error: "" });
  const [revision, setRevision] = useState(0);
  const key = enabled && id ? `${id}:${revision}` : "";
  useEffect(() => {
    if (!key || !id) { setState({ key: "", data: null, loading: false, error: "" }); return; }
    const controller = new AbortController();
    setState({ key, data: null, loading: true, error: "" });
    locationStore.getLocationImpact(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data, loading: false, error: "" });
    }).catch(error => { if (!controller.signal.aborted) setState({ key, data: null, loading: false, error: getApiErrorMessage(error?.response?.data || error, "Could not check location dependencies") }); });
    return () => controller.abort();
  }, [id, key]);
  return { data: key && state.key === key ? state.data : null, loading: Boolean(key && (state.key !== key || state.loading)), error: key && state.key === key ? state.error : "", reload: () => setRevision(value => value + 1) };
}

export default function LocationImpact({ result, action }: { result: ReturnType<typeof useLocationImpact>; action: "delete" | "deactivate" }) {
  if (result.loading) return <Text fontSize="sm"><Spinner size="xs" mr={2} />Checking location dependencies...</Text>;
  if (result.error) return <Alert status="error"><AlertIcon /><AlertDescription>{result.error}<Button size="xs" ml={2} onClick={result.reload}>Retry check</Button></AlertDescription></Alert>;
  if (!result.data) return null;
  return <Alert status={result.data.blockers.length ? "warning" : "info"} alignItems="start"><AlertIcon /><AlertDescription minW={0}>
    <Text fontWeight="700">{result.data.blockers.length ? `Resolve these items before you ${action}` : `No dependencies block this ${action === "delete" ? "deletion" : "deactivation"}`}</Text>
    <Stack mt={2} spacing={3}>{result.data.blockers.map(blocker => <Box key={blocker.key}>
      <Text fontSize="sm" fontWeight="600">{blocker.label}: {blocker.count}</Text>
      <Text fontSize="sm">{blocker.resolution}</Text>
      <Link as={NextLink} href={blocker.href} fontSize="sm" textDecoration="underline">{blocker.key === "employees" ? "Manage employees" : blocker.key === "hrScopes" ? "Review HR access" : blocker.key === "assets" ? "Manage inventory" : "Manage policy assignments"}</Link>
    </Box>)}</Stack>
  </AlertDescription></Alert>;
}
