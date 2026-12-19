"use client";

import { Alert, AlertDescription, AlertIcon, Box, Text } from "@chakra-ui/react";

export default function HrScopeNotice() {
  return <Alert status="info" alignItems="start" borderRadius="md">
    <AlertIcon />
    <Box><Text fontWeight="700">HR coverage is not configured</Text>
      <AlertDescription>Ask an HR Admin to assign the departments you manage, then sign in again. Employee access remains limited to your assigned coverage.</AlertDescription>
    </Box>
  </Alert>;
}
