"use client";

import React, { useRef, useState } from "react";
import {
  Box,
  Card,
  Flex,
  HStack,
  Icon,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { MdDragIndicator } from "react-icons/md";
import { FiMove } from "react-icons/fi";

export type ColumnId = "left" | "center" | "right";
export type BlockLayoutMap<T extends string> = Record<ColumnId, T[]>;
export type DropPosition = "before" | "after";

export const COLUMN_IDS: ColumnId[] = ["left", "center", "right"];

export function moveBlockInLayout<T extends string>(
  layout: BlockLayoutMap<T>,
  sourceId: T,
  targetColumn: ColumnId,
  targetBlockId?: T,
  position: DropPosition = "before"
): BlockLayoutMap<T> {
  if (targetBlockId && sourceId === targetBlockId) {
    return layout;
  }

  const next: BlockLayoutMap<T> = {
    left: layout.left.filter((id) => id !== sourceId),
    center: layout.center.filter((id) => id !== sourceId),
    right: layout.right.filter((id) => id !== sourceId),
  };

  const columnItems = [...next[targetColumn]];
  if (targetBlockId) {
    const targetIdx = columnItems.indexOf(targetBlockId);
    if (targetIdx !== -1) {
      const insertAt = position === "after" ? targetIdx + 1 : targetIdx;
      columnItems.splice(insertAt, 0, sourceId);
      next[targetColumn] = columnItems;
      return next;
    }
  }

  columnItems.push(sourceId);
  next[targetColumn] = columnItems;
  return next;
}

export function normalizeSavedLayout<T extends string>(
  saved: unknown,
  defaults: BlockLayoutMap<T>
): BlockLayoutMap<T> {
  if (!saved || typeof saved !== "object") {
    return defaults;
  }

  const allValidIds = new Set<T>([
    ...defaults.left,
    ...defaults.center,
    ...defaults.right,
  ]);
  const seen = new Set<T>();

  const next: BlockLayoutMap<T> = {
    left: [],
    center: [],
    right: [],
  };

  for (const col of COLUMN_IDS) {
    const rawCol = (saved as Record<string, unknown>)[col];
    if (!Array.isArray(rawCol)) continue;
    for (const item of rawCol) {
      if (typeof item === "string" && allValidIds.has(item as T) && !seen.has(item as T)) {
        seen.add(item as T);
        next[col].push(item as T);
      }
    }
  }

  // Ensure every default block exists even after new blocks are added in future releases
  for (const col of COLUMN_IDS) {
    for (const id of defaults[col]) {
      if (!seen.has(id)) {
        seen.add(id);
        next[col].push(id);
      }
    }
  }

  return next;
}

export function areLayoutsEqual<T extends string>(
  a: BlockLayoutMap<T>,
  b: BlockLayoutMap<T>
): boolean {
  return COLUMN_IDS.every(
    (col) =>
      a[col].length === b[col].length &&
      a[col].every((id, idx) => id === b[col][idx])
  );
}

interface DropInsertionLineProps {
  visible: boolean;
}

const DropInsertionLine: React.FC<DropInsertionLineProps> = ({ visible }) => {
  const lineColor = useColorModeValue("blue.500", "blue.300");

  if (!visible) return null;

  return (
    <Flex align="center" w="full" my={1} pointerEvents="none">
      <Box w="8px" h="8px" borderRadius="full" bg={lineColor} flexShrink={0} />
      <Box
        flex="1"
        h="3px"
        borderRadius="full"
        bg={lineColor}
        boxShadow="0 0 8px rgba(59, 130, 246, 0.45)"
      />
      <Box w="8px" h="8px" borderRadius="full" bg={lineColor} flexShrink={0} />
    </Flex>
  );
};

interface DraggableBlockProps<T extends string> {
  blockId: T;
  columnId: ColumnId;
  isDesktop: boolean;
  isDragging: boolean;
  dropIndicator: DropPosition | null;
  cardBg?: string;
  overflow?: string;
  onDragStartBlock: (blockId: T) => void;
  onDragOverBlock: (blockId: T, columnId: ColumnId, position: DropPosition) => void;
  onDragLeaveBlock: (blockId: T) => void;
  onDropOnBlock: (targetBlockId: T, columnId: ColumnId, position: DropPosition, droppedId?: T) => void;
  onDragEndBlock: () => void;
  children: React.ReactNode;
}

export function DraggableBlock<T extends string>({
  blockId,
  columnId,
  isDesktop,
  isDragging,
  dropIndicator,
  cardBg,
  overflow,
  onDragStartBlock,
  onDragOverBlock,
  onDragLeaveBlock,
  onDropOnBlock,
  onDragEndBlock,
  children,
}: DraggableBlockProps<T>) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isHandleHovered, setIsHandleHovered] = useState(false);

  const defaultSurfaceBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const draggingBorderColor = useColorModeValue("blue.400", "blue.300");
  const handleBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const handleHoverBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const handleBorder = useColorModeValue("gray.100", "whiteAlpha.100");
  const gripColor = useColorModeValue("gray.400", "gray.500");
  const gripHoverColor = useColorModeValue("blue.600", "blue.300");

  const getDropPosition = (event: React.DragEvent<HTMLDivElement>): DropPosition => {
    const rect = event.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    return event.clientY >= midpoint ? "after" : "before";
  };

  const handleDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isDesktop) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", blockId);

    if (cardRef.current && event.dataTransfer.setDragImage) {
      const rect = cardRef.current.getBoundingClientRect();
      const offsetX = Math.min(Math.max(event.clientX - rect.left, 24), rect.width - 24);
      event.dataTransfer.setDragImage(cardRef.current, offsetX, 16);
    }

    onDragStartBlock(blockId);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isDesktop) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    onDragOverBlock(blockId, columnId, getDropPosition(event));
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isDesktop) return;
    const related = event.relatedTarget as Node | null;
    if (related && event.currentTarget.contains(related)) return;
    onDragLeaveBlock(blockId);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (!isDesktop) return;
    event.preventDefault();
    event.stopPropagation();
    const droppedId = (event.dataTransfer.getData("text/plain") || undefined) as T | undefined;
    onDropOnBlock(blockId, columnId, getDropPosition(event), droppedId);
  };

  return (
    <Box
      ref={cardRef}
      data-block-id={blockId}
      data-column-id={columnId}
      w="full"
      minW={0}
      position="relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <DropInsertionLine visible={isDesktop && dropIndicator === "before"} />
      <Card
        bg={cardBg || defaultSurfaceBg}
        border={isDragging ? "2px dashed" : "1px solid"}
        borderColor={isDragging ? draggingBorderColor : borderColor}
        borderRadius="2xl"
        shadow={isDragging ? "lg" : "sm"}
        overflow={overflow}
        minW={0}
        w="full"
        opacity={isDragging ? 0.45 : 1}
        transform={isDragging ? "scale(0.99)" : "none"}
        transition="opacity 0.16s ease, transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease"
      >
        {isDesktop && (
          <Tooltip label="Drag to reposition block" placement="top" openDelay={450} hasArrow>
            <Flex
              data-drag-handle={blockId}
              draggable={isDesktop}
              onDragStart={handleDragStart}
              onDragEnd={onDragEndBlock}
              onMouseEnter={() => setIsHandleHovered(true)}
              onMouseLeave={() => setIsHandleHovered(false)}
              align="center"
              justify="space-between"
              px={4}
              py={1.5}
              bg={isHandleHovered ? handleHoverBg : handleBg}
              borderBottomWidth="1px"
              borderColor={handleBorder}
              borderTopRadius="2xl"
              cursor="grab"
              _active={{ cursor: "grabbing" }}
              userSelect="none"
              transition="background 0.15s ease"
              aria-label={`Drag handle for ${blockId} block`}
            >
              <HStack spacing={1.5}>
                <Icon
                  as={MdDragIndicator}
                  boxSize={3.5}
                  color={isHandleHovered ? gripHoverColor : gripColor}
                  transition="color 0.15s ease"
                />
                <Text
                  fontSize="10px"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                  color={isHandleHovered ? gripHoverColor : gripColor}
                  transition="color 0.15s ease"
                >
                  {isHandleHovered ? "Drag to move" : "Move block"}
                </Text>
              </HStack>
              <Flex gap="3px" align="center" opacity={isHandleHovered ? 1 : 0.55}>
                <Box w="18px" h="3px" borderRadius="full" bg={isHandleHovered ? gripHoverColor : gripColor} />
              </Flex>
            </Flex>
          </Tooltip>
        )}
        {children}
      </Card>
      <DropInsertionLine visible={isDesktop && dropIndicator === "after"} />
    </Box>
  );
}

interface ColumnDropZoneProps {
  columnId: ColumnId;
  isDesktop: boolean;
  isEmpty: boolean;
  isDragActive: boolean;
  isHovered: boolean;
  onDragOverColumn: (columnId: ColumnId) => void;
  onDragLeaveColumn: (columnId: ColumnId) => void;
  onDropOnColumn: (columnId: ColumnId, droppedId?: string) => void;
}

export const ColumnDropZone: React.FC<ColumnDropZoneProps> = ({
  columnId,
  isDesktop,
  isEmpty,
  isDragActive,
  isHovered,
  onDragOverColumn,
  onDragLeaveColumn,
  onDropOnColumn,
}) => {
  const idleBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const activeBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.14)");
  const idleBorder = useColorModeValue("gray.300", "gray.600");
  const activeBorder = useColorModeValue("blue.400", "blue.300");
  const mutedText = useColorModeValue("gray.500", "gray.400");
  const activeText = useColorModeValue("blue.600", "blue.300");

  if (!isDesktop || (!isEmpty && !isDragActive)) {
    return null;
  }

  return (
    <Flex
      data-column-dropzone={columnId}
      direction="column"
      align="center"
      justify="center"
      gap={1.5}
      minH={isEmpty ? "140px" : "68px"}
      px={4}
      py={3}
      borderRadius="2xl"
      border="2px dashed"
      borderColor={isHovered ? activeBorder : idleBorder}
      bg={isHovered ? activeBg : idleBg}
      color={isHovered ? activeText : mutedText}
      transition="all 0.16s ease"
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        onDragOverColumn(columnId);
      }}
      onDragLeave={(event) => {
        const related = event.relatedTarget as Node | null;
        if (related && event.currentTarget.contains(related)) return;
        onDragLeaveColumn(columnId);
      }}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const droppedId = event.dataTransfer.getData("text/plain") || undefined;
        onDropOnColumn(columnId, droppedId);
      }}
    >
      <Icon as={FiMove} boxSize={4} />
      <Text fontSize="xs" fontWeight="700">
        {isEmpty ? "Drop block in this column" : "Drop at end of column"}
      </Text>
    </Flex>
  );
};
