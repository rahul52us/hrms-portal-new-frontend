"use client";

import { Badge, Button, HStack, Icon } from "@chakra-ui/react";
import { FiCheckCircle, FiUpload, FiUserPlus, FiUsers } from "react-icons/fi";
import {
  V2PageHeader,
  useWorkspaceV2Tokens,
} from "@/app/component/common/WorkspaceV2Primitives";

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
  activeUsers,
}: Props) => {
  const t = useWorkspaceV2Tokens();

  return (
    <V2PageHeader
      eyebrow="Workforce"
      titlePrefix="Employee"
      titleHighlight="Directory"
      subtitle="Manage employees, reporting lines, policies, and onboarding in one workspace."
      icon={FiUsers}
      badges={
        <HStack spacing={2} flexWrap="wrap">
          <Badge
            bg={t.pillBg}
            color={t.pillColor}
            borderRadius="full"
            px={2.5}
            py={0.5}
            fontSize="11px"
            fontWeight="700"
            display="inline-flex"
            alignItems="center"
            gap={1.5}
          >
            <Icon as={FiUsers} boxSize={3} />
            <span>
              {totalUsers} {totalUsers === 1 ? "Employee" : "Employees"}
            </span>
          </Badge>
          {typeof activeUsers === "number" && (
            <Badge
              colorScheme="green"
              variant="subtle"
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="11px"
              fontWeight="700"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Icon as={FiCheckCircle} boxSize={3} />
              <span>{activeUsers} Active</span>
            </Badge>
          )}
        </HStack>
      }
      actions={
        <>
          {canOpenBulk && (
            <Button
              leftIcon={<Icon as={FiUpload} boxSize={3.5} />}
              variant="outline"
              onClick={onOpenBulk}
              size="sm"
              h="36px"
              flex={{ base: "1", sm: "0 0 auto" }}
              px={3.5}
              borderRadius="full"
              borderColor={t.borderColor}
              bg={t.surfaceBg}
              color={t.headingColor}
              fontWeight="600"
              whiteSpace="nowrap"
              _hover={{
                bg: t.hoverSurfaceBg,
                transform: "translateY(-1px)",
              }}
              _active={{ transform: "translateY(0)" }}
              transition="all 0.2s"
            >
              Excel Upload
            </Button>
          )}

          {canOpenCreate && (
            <Button
              leftIcon={<Icon as={FiUserPlus} boxSize={3.5} />}
              onClick={onOpenCreate}
              size="sm"
              h="36px"
              flex={{ base: "1", sm: "0 0 auto" }}
              px={3.5}
              borderRadius="full"
              colorScheme="blue"
              bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
              color="white"
              fontWeight="700"
              whiteSpace="nowrap"
              _hover={{
                opacity: 0.94,
                transform: "translateY(-1px)",
                boxShadow: t.heroIconShadow,
              }}
              _active={{ transform: "translateY(0)" }}
              transition="all 0.2s"
            >
              Add Employee
            </Button>
          )}
        </>
      }
    />
  );
};

export default UsersHeader;
