"use client";

import React from "react";
import { Box, SimpleGrid, Text } from "@chakra-ui/react";
import {
  MobileCard,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";

export interface HrMobileKpiItem {
  label: string;
  value: string | number;
  color?: string;
}

/**
 * Unified native APK KPI summary strip matching MobileEmployeesScreen and
 * MobileAttendanceScreen 1:1 (single rounded white card with hairline vertical dividers).
 */
export const HrMobileKpiStrip: React.FC<{
  items: HrMobileKpiItem[];
  mb?: any;
}> = ({ items, mb }) => {
  const t = useMobileAppTokens();
  const cols = Math.min(4, Math.max(1, items.length));

  return (
    <MobileCard p={3.5} mb={mb}>
      <SimpleGrid columns={cols} spacing={1}>
        {items.map((item, idx) => {
          const displayVal =
            typeof item.value === "number" ? item.value.toLocaleString() : String(item.value ?? "");
          const valFontSize =
            displayVal.length >= 9 ? "14px" : displayVal.length >= 6 ? "16.5px" : items.length >= 4 ? "19px" : "22px";
          return (
          <Box
            key={item.label}
            textAlign="center"
            py={1}
            px={1}
            minW={0}
            borderRightWidth={idx < items.length - 1 ? "1px" : "0"}
            borderColor={t.divider}
          >
            <Text
              fontSize={valFontSize}
              fontWeight="800"
              color={item.color || t.heading}
              lineHeight="1.1"
              sx={{ fontVariantNumeric: "tabular-nums" }}
              noOfLines={1}
            >
              {displayVal}
            </Text>
            <Text
              fontSize="10px"
              fontWeight="700"
              color={t.muted}
              mt={1}
              noOfLines={1}
            >
              {item.label}
            </Text>
          </Box>
          );
        })}
      </SimpleGrid>
    </MobileCard>
  );
};
