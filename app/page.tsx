"use client";

import { Center, Spinner, Text, VStack } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import LoginPage from "./(authentication)/login/page";
import { getDefaultAuthenticatedRoute } from "./config/utils/roleAccess";
import stores from "./store/stores";

const RootPage = observer(() => {
  const router = useRouter();
  const { user, sessionReady } = stores.auth;
  const destination = user ? getDefaultAuthenticatedRoute(user) : "";

  useEffect(() => {
    if (sessionReady && user && destination) {
      router.replace(destination);
    }
  }, [destination, router, sessionReady, user]);

  if (!sessionReady || (user && destination)) {
    return (
      <Center minH="100dvh" w="100%" bg="#0B1230" px={6}>
        <VStack spacing={4}>
          <img
            src="/images/hrms-icon.png"
            alt="HRMS"
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              boxShadow: "0 16px 40px rgba(79, 70, 229, 0.45)",
            }}
          />
          <Spinner size="md" color="cyan.300" thickness="3px" speed="0.7s" />
          <Text fontSize="xs" fontWeight="600" letterSpacing="0.14em" textTransform="uppercase" color="whiteAlpha.700">
            HRMS Portal
          </Text>
        </VStack>
      </Center>
    );
  }

  return <LoginPage />;
});

export default RootPage;
