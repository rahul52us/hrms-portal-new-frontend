"use client";

import {
  OrganizationNode,
  OrganizationPageInfo,
} from "@/app/store/organizationStore/organizationStore";
import {
  Badge,
  Box,
  Button,
  Center,
  Flex,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { ChevronDown, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { useMemo, useState } from "react";
import { Tree, TreeNode } from "react-organizational-chart";

type Props = {
  nodes: OrganizationNode[];
  roots: string[];
  rootPageInfo: OrganizationPageInfo;
  childrenPageInfo: Record<string, OrganizationPageInfo>;
  loadingChildrenIds: string[];
  isLoadingRoots: boolean;
  onLoadChildren: (_managerId: string, _append?: boolean) => Promise<void>;
  onLoadMoreRoots: () => Promise<void>;
  onSelect: (_node: OrganizationNode) => void;
};

function roleLabel(role: string) {
  const labels: Record<string, string> = {
    user: "Employee",
    departmenthead: "Department Head",
    hradmin: "HR Admin",
    hr: "HR",
  };

  return labels[role] || role || "Employee";
}

function getDepartmentColor(dept?: string, role?: string) {
  const str = (dept || role || "").toLowerCase();
  if (str.includes("hr") || str.includes("human")) return "purple";
  if (str.includes("sale")) return "yellow";
  if (str.includes("admin")) return "green";
  if (str.includes("finance")) return "yellow";
  if (str.includes("tech") || str.includes("dev") || str.includes("soft")) return "blue";
  return "gray";
}

const OrganizationTree = ({
  nodes,
  roots,
  rootPageInfo,
  childrenPageInfo,
  loadingChildrenIds,
  isLoadingRoots,
  onLoadChildren,
  onLoadMoreRoots,
  onSelect,
}: Props) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState<number>(1);
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const cardBg = useColorModeValue("white", "gray.800");
  const rootBg = useColorModeValue("white", "gray.800");
  const headingColor = useColorModeValue("gray.800", "white");
  const subTextColor = useColorModeValue("gray.600", "gray.300");
  const muted = useColorModeValue("gray.500", "gray.400");
  const connectorColor = useColorModeValue(
    "var(--chakra-colors-blue-300)",
    "var(--chakra-colors-blue-600)"
  );
  const deptBadgeBg = useColorModeValue("white", "gray.800");
  const mobileConnectorBorder = useColorModeValue("blue.200", "blue.700");

  const nodeById = useMemo(
    () => new Map(nodes.map((node) => [node._id, node])),
    [nodes]
  );

  const toggleNode = (node: OrganizationNode) => {
    if (expandedIds.has(node._id)) {
      setExpandedIds((current) => {
        const next = new Set(current);
        next.delete(node._id);
        return next;
      });
      return;
    }

    setExpandedIds((current) => new Set(current).add(node._id));
    if (node.directReportCount > 0 && !childrenPageInfo[node._id]) {
      onLoadChildren(node._id).catch(() => undefined);
    }
  };

  const renderNodeCard = (node: OrganizationNode, compact = false) => {
    const deptColor = getDepartmentColor(node.department, node.role);
    const isExpanded = expandedIds.has(node._id);
    const isLoadingChildren = loadingChildrenIds.includes(node._id);
    const accentColor = deptColor === "gray" ? "blue" : deptColor;

    return (
      <Box
        w={compact ? "full" : { md: "205px", lg: "225px", xl: "240px" }}
        bg={cardBg}
        borderWidth="1px"
        borderColor={borderColor}
        borderBottomWidth="4px"
        borderBottomColor={`${accentColor}.500`}
        borderRadius="xl"
        p={3}
        pb={node.directReportCount > 0 ? 1.5 : 3}
        boxShadow="sm"
        position="relative"
        zIndex={2}
        transition="all 0.2s"
        _hover={{ transform: "translateY(-1px)", boxShadow: "md" }}
        cursor="pointer"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
      >
        <Flex align="flex-start" gap={3}>
          <Avatar
            size={compact ? "sm" : "md"}
            name={node.name}
            src={node.pic?.url || undefined}
            borderRadius="lg"
            flexShrink={0}
          />
          <Box textAlign="left" minW={0} flex={1}>
            <Flex align="center" justify="space-between" gap={2}>
              <Text
                fontSize="sm"
                fontWeight="700"
                color={headingColor}
                noOfLines={2}
                lineHeight={1.25}
              >
                {node.name}
              </Text>
              {compact && node.department ? (
                <Badge
                  colorScheme={deptColor}
                  variant="subtle"
                  borderRadius="full"
                  fontSize="10px"
                  textTransform="none"
                  px={2}
                  flexShrink={0}
                >
                  {node.department}
                </Badge>
              ) : null}
            </Flex>
            <Text fontSize="xs" color={subTextColor} noOfLines={1} mt={0.5}>
              {node.designation || roleLabel(node.role)}
            </Text>
            <Text fontSize="11px" color={muted} noOfLines={1} mt={0.5}>
              {node.directReportCount > 0
                ? `${node.directReportCount} direct ${node.directReportCount === 1 ? "report" : "reports"}`
                : node.officeLocation?.name || roleLabel(node.role)}
            </Text>
          </Box>
        </Flex>

        {node.directReportCount > 0 && (
          <Center mt={1.5}>
            <Box
              as="button"
              type="button"
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                toggleNode(node);
              }}
              color={muted}
              _hover={{ color: headingColor }}
              p={1}
              borderRadius="md"
              transition="all 0.2s"
            >
              {isLoadingChildren ? (
                <Spinner size="xs" />
              ) : isExpanded ? (
                <ChevronDown size={15} style={{ transform: "rotate(180deg)" }} />
              ) : (
                <ChevronDown size={15} />
              )}
            </Box>
          </Center>
        )}
      </Box>
    );
  };

  const renderNode = (nodeId: string, path = new Set<string>()): React.ReactNode => {
    const node = nodeById.get(nodeId);
    if (!node || path.has(nodeId)) {
      return null;
    }

    const nextPath = new Set(path);
    nextPath.add(nodeId);
    const childIds = node.directReportIds.filter((id) => nodeById.has(id));
    const isExpanded = expandedIds.has(nodeId);
    const isLoadingChildren = loadingChildrenIds.includes(nodeId);
    const childPage = childrenPageInfo[nodeId];
    const deptColor = getDepartmentColor(node.department, node.role);

    const hasDeptBadge = Boolean(node.department);
    const labelContent = (
      <Flex
        direction="column"
        align="center"
        display="inline-flex"
        m={1.5}
        position="relative"
        maxW="250px"
      >
        <Box
          mb={6}
          px={3.5}
          py={1}
          borderRadius="full"
          borderWidth="2px"
          borderColor={hasDeptBadge ? `${deptColor}.400` : connectorColor}
          bg={deptBadgeBg}
          color={hasDeptBadge ? `${deptColor}.500` : muted}
          fontWeight="bold"
          fontSize="xs"
          boxShadow="sm"
          whiteSpace="nowrap"
          position="relative"
          zIndex={2}
        >
          {hasDeptBadge ? node.department : "No department"}
          <Box
            position="absolute"
            bottom="-24px"
            left="50%"
            transform="translateX(-50%)"
            w="2px"
            h="24px"
            bg={connectorColor}
            zIndex={1}
          />
        </Box>
        {renderNodeCard(node)}
      </Flex>
    );

    if (!isExpanded || childIds.length === 0) {
      return <TreeNode key={nodeId} label={labelContent} />;
    }

    return (
      <TreeNode key={nodeId} label={labelContent}>
        {childIds.map((childId) => renderNode(childId, nextPath))}

        {isLoadingChildren && childIds.length === 0 && (
          <TreeNode label={<Spinner size="md" color="blue.500" m={4} />} />
        )}

        {childPage?.hasNextPage && (
          <TreeNode
            label={
              <Button
                size="sm"
                variant="outline"
                m={4}
                isLoading={isLoadingChildren}
                onClick={() => onLoadChildren(nodeId, true).catch(() => undefined)}
              >
                Load more reports
              </Button>
            }
          />
        )}
      </TreeNode>
    );
  };

  const renderMobileNode = (nodeId: string, path = new Set<string>()): React.ReactNode => {
    const node = nodeById.get(nodeId);
    if (!node || path.has(nodeId)) {
      return null;
    }

    const nextPath = new Set(path);
    nextPath.add(nodeId);
    const childIds = node.directReportIds.filter((id) => nodeById.has(id));
    const isExpanded = expandedIds.has(nodeId);
    const isLoadingChildren = loadingChildrenIds.includes(nodeId);
    const childPage = childrenPageInfo[nodeId];

    return (
      <Stack key={nodeId} spacing={2.5}>
        {renderNodeCard(node, true)}
        {isExpanded && (
          <Stack
            spacing={2.5}
            pl={4}
            ml={3}
            borderLeftWidth="2px"
            borderLeftStyle="dashed"
            borderColor={mobileConnectorBorder}
          >
            {childIds.map((childId) => renderMobileNode(childId, nextPath))}
            {isLoadingChildren && childIds.length === 0 && (
              <HStack py={2} color={muted}>
                <Spinner size="xs" color="blue.500" />
                <Text fontSize="xs">Loading direct reports...</Text>
              </HStack>
            )}
            {childPage?.hasNextPage && (
              <Button
                size="xs"
                variant="outline"
                alignSelf="flex-start"
                isLoading={isLoadingChildren}
                onClick={() => onLoadChildren(nodeId, true).catch(() => undefined)}
              >
                Load more reports
              </Button>
            )}
          </Stack>
        )}
      </Stack>
    );
  };

  if (roots.length === 0) {
    return (
      <Box py={12} textAlign="center">
        <Text fontWeight="700">No organization roots found</Text>
        <Text mt={1} fontSize="sm" color={muted}>
          Assign reporting managers or review hierarchy issues to build the chart.
        </Text>
      </Box>
    );
  }

  return (
    <Box w="full" minW={0}>
      {/* Tablet & Desktop Visual Tree */}
      <Box display={{ base: "none", md: "block" }}>
        <Flex justify="space-between" align="center" mb={3} gap={2} wrap="wrap">
          <Text fontSize="xs" color={muted}>
            Click any employee card to view hierarchy details or update reporting manager. Scroll horizontally if the tree overflows.
          </Text>
          <HStack spacing={1.5}>
            <Tooltip label="Zoom out" hasArrow>
              <IconButton
                aria-label="Zoom out chart"
                icon={<ZoomOut size={15} />}
                size="xs"
                variant="outline"
                borderRadius="lg"
                isDisabled={zoom <= 0.6}
                onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
              />
            </Tooltip>
            <Tooltip label="Fit chart to view" hasArrow>
              <Button
                size="xs"
                variant="outline"
                borderRadius="lg"
                fontWeight="600"
                onClick={() => setZoom(roots.length >= 5 ? 0.78 : roots.length === 4 ? 0.88 : 1)}
              >
                Fit
              </Button>
            </Tooltip>
            <Button
              size="xs"
              variant="ghost"
              fontWeight="600"
              minW="48px"
              onClick={() => setZoom(1)}
            >
              {Math.round(zoom * 100)}%
            </Button>
            <Tooltip label="Zoom in" hasArrow>
              <IconButton
                aria-label="Zoom in chart"
                icon={<ZoomIn size={15} />}
                size="xs"
                variant="outline"
                borderRadius="lg"
                isDisabled={zoom >= 1.15}
                onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
              />
            </Tooltip>
          </HStack>
        </Flex>

        <Box
          overflowX="auto"
          pb={4}
          pt={2}
          minH="440px"
          sx={{
            scrollbarWidth: "thin",
            "&::-webkit-scrollbar": { height: "8px" },
            "&::-webkit-scrollbar-track": { background: "transparent" },
            "&::-webkit-scrollbar-thumb": { background: "rgba(100,116,139,0.35)", borderRadius: "9999px" },
          }}
        >
          <Box
            minW="fit-content"
            mx="auto"
            style={{ zoom }}
          >
            <Tree
              lineWidth="2px"
              lineColor={connectorColor}
              lineBorderRadius="8px"
              lineStyle="dashed"
              label={
                <Box
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  w="fit-content"
                  mx="auto"
                  px={6}
                  py={1.5}
                  borderRadius="full"
                  borderWidth="1.5px"
                  borderColor="purple.400"
                  bg={rootBg}
                  color="purple.500"
                  fontWeight="700"
                  fontSize="sm"
                  mb={3}
                  boxShadow="sm"
                  whiteSpace="nowrap"
                >
                  Company Organization
                </Box>
              }
            >
              {roots.map((rootId) => renderNode(rootId))}

              {rootPageInfo.hasNextPage && (
                <TreeNode
                  label={
                    <Button
                      mt={4}
                      variant="outline"
                      isLoading={isLoadingRoots}
                      onClick={onLoadMoreRoots}
                    >
                      Load more top-level employees
                    </Button>
                  }
                />
              )}
            </Tree>
          </Box>
        </Box>
      </Box>

      {/* Mobile Vertical Hierarchy Tree */}
      <Box display={{ base: "block", md: "none" }}>
        <Stack spacing={3}>
          <Center>
            <Box
              display="inline-flex"
              alignItems="center"
              px={5}
              py={1.5}
              borderRadius="full"
              borderWidth="1.5px"
              borderColor="purple.400"
              bg={rootBg}
              color="purple.500"
              fontWeight="700"
              fontSize="xs"
              boxShadow="sm"
            >
              Company Organization
            </Box>
          </Center>
          <Stack spacing={3}>{roots.map((rootId) => renderMobileNode(rootId))}</Stack>
          {rootPageInfo.hasNextPage && (
            <Button
              size="sm"
              variant="outline"
              w="full"
              isLoading={isLoadingRoots}
              onClick={onLoadMoreRoots}
            >
              Load more top-level employees
            </Button>
          )}
        </Stack>
      </Box>
    </Box>
  );
};

export default OrganizationTree;
