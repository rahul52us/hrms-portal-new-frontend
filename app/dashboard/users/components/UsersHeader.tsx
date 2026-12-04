"use client";

import { PageBanner } from "../../../component/common/PageBanner/PageBanner";
import { Button, Flex, Icon, useColorModeValue } from "@chakra-ui/react";
import { FiUpload, FiUserPlus, FiUsers } from "react-icons/fi";

type Props = {
  onOpenBulk: () => void;
  onOpenCreate: () => void;
  borderColor: string;
  muted: string;
  canOpenBulk?: boolean;
  canOpenCreate?: boolean;
  totalUsers?: number;
  activeUsers?: number;
};

const UsersHeader = ({
  onOpenBulk,
  onOpenCreate,
  canOpenBulk = true,
  canOpenCreate = true,
  totalUsers = 0,
}: Props) => {
  const outlineButtonHoverBg = useColorModeValue("purple.50", "gray.700");
  const gradientFrom = useColorModeValue("blue.600", "blue.400");
  const gradientTo = useColorModeValue("purple.600", "purple.400");

  return (
    <PageBanner
      titlePrefix="Employee"
      titleHighlight="Directory"
      subtitle="Manage employees, reporting lines, and onboarding."
      icon={FiUsers}
      statLabel={`${totalUsers} ${totalUsers === 1 ? "Employee" : "Employees"}`}
      statIcon={FiUsers}
      showBackButton={false}
      colorScheme="purple"
    >
      <Flex
        gap={3}
        wrap="wrap"
        w={{ base: "100%", sm: "auto" }}
        justify={{ base: "flex-start", sm: "flex-end" }}
        direction={{ base: "column", sm: "row" }}
      >
        {canOpenBulk && (
          <Button
            leftIcon={<Icon as={FiUpload} />}
            variant="outline"
            onClick={onOpenBulk}
            size="md"
            w={{ base: "full", sm: "auto" }}
            px={5}
            borderRadius="full"
            borderWidth="2px"
            borderColor="purple.400"
            color="purple.500"
            _hover={{
              bg: outlineButtonHoverBg,
              borderColor: "purple.500",
              transform: "translateY(-1px)",
              boxShadow: "sm",
            }}
            _active={{ transform: "translateY(0)" }}
            transition="all 0.2s"
          >
            Excel Upload
          </Button>
        )}

        {canOpenCreate && (
          <Button
            leftIcon={<Icon as={FiUserPlus} />}
            onClick={onOpenCreate}
            size="md"
            w={{ base: "full", sm: "auto" }}
            px={5}
            borderRadius="full"
            bgGradient={`linear(to-r, ${gradientFrom}, ${gradientTo})`}
            color="white"
            _hover={{
              bgGradient: `linear(to-r, blue.500, purple.500)`,
              transform: "translateY(-1px)",
              boxShadow: "md",
            }}
            _active={{ transform: "translateY(0)" }}
            transition="all 0.2s"
          >
            Add Employee
          </Button>
        )}
      </Flex>
    </PageBanner>
  );
};

export default UsersHeader;
