"use client";

import { Box, Flex, HStack, Text, IconButton, Icon, useColorModeValue, Heading, useTheme } from "@chakra-ui/react";
import { FiArrowLeft } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

export interface PageBannerProps {
  titlePrefix?: string;
  titleHighlight?: string;
  title?: string; // Fallback if no prefix/highlight
  subtitle?: string;
  icon?: any;
  statLabel?: string;
  statIcon?: any;
  showBackButton?: boolean;
  onBack?: () => void;
  colorScheme?: string; // default is "purple"
  children?: React.ReactNode;
}

export const PageBanner = ({
  titlePrefix,
  titleHighlight,
  title,
  subtitle,
  icon,
  statLabel,
  statIcon,
  showBackButton = true,
  onBack,
  colorScheme = "purple",
  children,
}: PageBannerProps) => {
  const router = useRouter();
  const isHrMobile = useIsHrAdminMobile();
  
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const bg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const textColor = useColorModeValue("gray.900", "white");
  const subtitleColor = useColorModeValue("gray.600", "gray.400");
  const backBg = useColorModeValue("gray.100", "gray.700");
  const backHoverBg = useColorModeValue("gray.200", "gray.600");
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const iconGlow = `${brandScale[500] || "#2563EB"}47`;
  const statBg = useColorModeValue(`${colorScheme}.50`, "whiteAlpha.100");
  const statColor = useColorModeValue(`${colorScheme}.700`, `${colorScheme}.300`);
  const titleHighlightGradient = useColorModeValue(
    `linear(to-r, ${colorScheme}.500, purple.600)`,
    `linear(to-r, ${colorScheme}.300, purple.400)`
  );

  if (isHrMobile) {
    if (!showBackButton && !statLabel && !children) return null;
    return (
      <Flex align="center" justify="space-between" gap={2} wrap="wrap" w="full" minW={0}>
        <HStack spacing={2} minW={0}>
          {showBackButton && (
            <IconButton
              aria-label="Go back"
              icon={<FiArrowLeft />}
              variant="outline"
              size="sm"
              w="36px"
              h="36px"
              minW="36px"
              borderRadius="full"
              bg={bg}
              borderColor={borderColor}
              onClick={handleBack}
            />
          )}
          {statLabel && (
            <HStack spacing={1.5} px={3} py={1.5} borderRadius="full" bg={statBg} color={statColor} fontSize="11.5px" fontWeight="800">
              {statIcon && <Icon as={statIcon} boxSize="13px" />}
              <Text>{statLabel}</Text>
            </HStack>
          )}
        </HStack>
        {children}
      </Flex>
    );
  }

  return (
    <Box
      bg={bg}
      borderWidth="1px"
      borderColor={borderColor}
      rounded={{ base: "xl", md: "2xl" }}
      px={{ base: 4, md: 6 }}
      py={{ base: 4, md: 5 }}
      shadow="sm"
      w="full"
    >
      <Flex direction={{ base: "column", lg: "row" }} justify="space-between" align={{ base: "flex-start", lg: "center" }} gap={4}>
        <HStack spacing={{ base: 3, md: 4 }} align="center" minW={0} flex="1">
          {showBackButton && (
            <IconButton
              aria-label="Go back"
              icon={<FiArrowLeft />}
              variant="ghost"
              colorScheme="gray"
              isRound
              onClick={handleBack}
              size="md"
              bg={backBg}
              _hover={{ bg: backHoverBg }}
              flexShrink={0}
            />
          )}

          {icon && (
            <Flex
              flexShrink={0}
              w={{ base: "42px", md: "48px" }}
              h={{ base: "42px", md: "48px" }}
              bgGradient="linear(to-br, blue.500, purple.600)"
              rounded="2xl"
              align="center"
              justify="center"
              boxShadow={`0 8px 20px ${iconGlow}`}
            >
              <Icon as={icon} boxSize={{ base: 5, md: 6 }} color="white" />
            </Flex>
          )}

          <Box minW={0}>
            <Heading size={{ base: "md", md: "lg" }} fontWeight="800" letterSpacing="tight" lineHeight="1.2">
              {titlePrefix && (
                <Box as="span" color={textColor}>
                  {titlePrefix}{" "}
                </Box>
              )}
              {titleHighlight && (
                <Box as="span" bgGradient={titleHighlightGradient} bgClip="text">
                  {titleHighlight}
                </Box>
              )}
              {!titlePrefix && !titleHighlight && title && (
                <Box as="span" color={textColor}>
                  {title}
                </Box>
              )}
            </Heading>

            {subtitle && (
              <Text
                mt={1}
                fontSize={{ base: "xs", md: "sm" }}
                fontWeight="500"
                color={subtitleColor}
                lineHeight="1.45"
              >
                {subtitle}
              </Text>
            )}
          </Box>
        </HStack>

        {(statLabel || children) && (
          <Flex
            gap={3}
            w={{ base: "100%", lg: "auto" }}
            justify={{ base: "flex-start", lg: "flex-end" }}
            align="center"
            wrap="wrap"
            flexShrink={0}
          >
            {statLabel && (
              <Box
                bg={statBg}
                color={statColor}
                borderRadius="full"
                px={3.5}
                py={1.5}
                fontSize="xs"
                fontWeight="700"
                letterSpacing="0.04em"
                whiteSpace="nowrap"
                w="fit-content"
                flexShrink={0}
              >
                <Flex align="center" justify="center" gap={1.5}>
                  {statIcon && <Icon as={statIcon} boxSize={3.5} />}
                  <span>{statLabel}</span>
                </Flex>
              </Box>
            )}

            {children && (
              <Box w={{ base: "100%", sm: "auto" }}>
                {children}
              </Box>
            )}
          </Flex>
        )}
      </Flex>
    </Box>
  );
};
