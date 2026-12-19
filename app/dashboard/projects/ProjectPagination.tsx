import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { Badge, HStack, IconButton, Text, Tooltip } from "@chakra-ui/react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { emptyPage } from "./projectApi";

export default function ProjectPagination({ value, loading, onPage }: { value: typeof emptyPage; loading: boolean; onPage: (page: number) => void }) {
  const t = useWorkspaceV2Tokens();
  return (
    <HStack justify="space-between" px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor} flexWrap="wrap" gap={3}>
      <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>
        {value.total} {value.total === 1 ? "record" : "records"}
      </Text>
      <HStack spacing={2}>
        <Tooltip label="Previous page">
          <IconButton
            aria-label="Previous page"
            size="xs"
            borderRadius="full"
            borderColor={t.borderColor}
            variant="outline"
            icon={<FiChevronLeft />}
            isDisabled={loading || value.page <= 1}
            onClick={() => onPage(value.page - 1)}
          />
        </Tooltip>
        <Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={t.borderColor} fontSize="xs" fontWeight="700">
          {value.page} / {value.totalPages}
        </Badge>
        <Tooltip label="Next page">
          <IconButton
            aria-label="Next page"
            size="xs"
            borderRadius="full"
            borderColor={t.borderColor}
            variant="outline"
            icon={<FiChevronRight />}
            isDisabled={loading || value.page >= value.totalPages}
            onClick={() => onPage(value.page + 1)}
          />
        </Tooltip>
      </HStack>
    </HStack>
  );
}
