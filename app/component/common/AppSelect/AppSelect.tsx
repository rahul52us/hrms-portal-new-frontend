"use client";

import React, { useMemo } from "react";
import {
  Box,
  Button,
  Flex,
  Icon,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiCheck, FiChevronDown } from "react-icons/fi";

export interface AppSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface AppSelectProps {
  value?: string | number;
  onChange?: (event: any) => void;
  name?: string;
  id?: string;
  placeholder?: string;
  isDisabled?: boolean;
  disabled?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  h?: any;
  minH?: any;
  w?: any;
  minW?: any;
  maxW?: any;
  flex?: any;
  bg?: string;
  borderColor?: string;
  color?: string;
  borderRadius?: any;
  rounded?: any;
  fontSize?: any;
  fontWeight?: any;
  variant?: string;
  "aria-label"?: string;
  _hover?: any;
  _focus?: any;
  children?: React.ReactNode;
}

function extractOptionText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractOptionText).join("");
  }
  if (React.isValidElement(node)) {
    return extractOptionText((node.props as any)?.children);
  }
  return "";
}

function collectOptions(children: React.ReactNode): AppSelectOption[] {
  const options: AppSelectOption[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === React.Fragment) {
      options.push(...collectOptions((child.props as any)?.children));
      return;
    }

    if (child.type === "option") {
      const props = child.props as any;
      const label = extractOptionText(props.children);
      const value =
        props.value !== undefined && props.value !== null
          ? String(props.value)
          : label;
      options.push({
        value,
        label: label || value,
        disabled: Boolean(props.disabled),
      });
    }
  });

  return options;
}

const SIZE_HEIGHT_MAP: Record<string, string> = {
  xs: "28px",
  sm: "34px",
  md: "40px",
  lg: "46px",
};

const SIZE_FONT_MAP: Record<string, string> = {
  xs: "xs",
  sm: "xs",
  md: "sm",
  lg: "sm",
};

const AppSelect: React.FC<AppSelectProps> = ({
  value,
  onChange,
  name,
  id,
  placeholder,
  isDisabled = false,
  disabled = false,
  size = "md",
  h,
  minH,
  w,
  minW,
  maxW,
  flex,
  bg,
  borderColor,
  color,
  borderRadius,
  rounded,
  fontSize,
  fontWeight,
  "aria-label": ariaLabel,
  _hover,
  _focus,
  children,
}) => {
  const defaultBg = useColorModeValue("white", "gray.700");
  const defaultBorder = useColorModeValue("gray.200", "gray.600");
  const defaultText = useColorModeValue("gray.800", "white");
  const mutedText = useColorModeValue("gray.400", "gray.400");
  const hoverBorder = useColorModeValue("gray.300", "gray.500");
  const menuBg = useColorModeValue("white", "gray.800");
  const menuBorder = useColorModeValue("gray.200", "gray.700");
  const itemHoverBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const selectedItemBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.16)");
  const selectedItemColor = useColorModeValue("blue.600", "blue.300");

  const stringValue = value !== undefined && value !== null ? String(value) : "";
  const isControlDisabled = Boolean(isDisabled || disabled);

  const parsedOptions = useMemo(() => collectOptions(children), [children]);

  const options = useMemo(() => {
    if (placeholder && !parsedOptions.some((opt) => opt.value === "")) {
      return [{ value: "", label: placeholder, disabled: false }, ...parsedOptions];
    }
    return parsedOptions;
  }, [parsedOptions, placeholder]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === stringValue),
    [options, stringValue]
  );

  const displayLabel = selectedOption?.label || placeholder || "Select...";
  const isShowingPlaceholder = !stringValue && Boolean(placeholder || selectedOption?.value === "");

  const resolvedHeight = h || SIZE_HEIGHT_MAP[size] || "40px";
  const resolvedFontSize = fontSize || SIZE_FONT_MAP[size] || "sm";
  const resolvedRadius = rounded || borderRadius || "xl";

  const handleSelect = (nextValue: string) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: nextValue,
        },
      });
    }
  };

  return (
    <Box w={w || "full"} minW={minW ?? 0} maxW={maxW} flex={flex}>
      <Menu matchWidth autoSelect={false} isLazy>
        <MenuButton
          as={Button}
          id={id}
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          w="full"
          minW={0}
          h={resolvedHeight}
          minH={minH}
          px={size === "sm" ? 3 : 3.5}
          bg={bg || defaultBg}
          borderWidth="1px"
          borderColor={borderColor || defaultBorder}
          borderRadius={resolvedRadius}
          color={isShowingPlaceholder ? mutedText : color || defaultText}
          fontSize={resolvedFontSize}
          fontWeight={fontWeight || (isShowingPlaceholder ? "400" : "500")}
          textAlign="left"
          variant="outline"
          isDisabled={isControlDisabled}
          _hover={
            _hover || {
              borderColor: hoverBorder,
              bg: bg || defaultBg,
            }
          }
          _active={{
            bg: bg || defaultBg,
          }}
          _focus={
            _focus || {
              borderColor: "blue.400",
              boxShadow: "0 0 0 1px var(--chakra-colors-blue-400)",
            }
          }
          _disabled={{
            opacity: 0.6,
            cursor: "not-allowed",
          }}
          sx={{
            "& > span": {
              display: "flex",
              alignItems: "center",
              width: "100%",
              minWidth: 0,
              flex: 1,
            },
          }}
        >
          <Flex align="center" justify="space-between" gap={2} w="full" minW={0}>
            <Text as="span" noOfLines={1} flex="1" minW={0} textAlign="left">
              {displayLabel}
            </Text>
            <Icon
              as={FiChevronDown}
              boxSize={4}
              color={mutedText}
              flexShrink={0}
            />
          </Flex>
        </MenuButton>

        <Portal>
          <MenuList
            zIndex={2000}
            bg={menuBg}
            borderColor={menuBorder}
            borderWidth="1px"
            borderRadius="xl"
            boxShadow="xl"
            py={1.5}
            px={1.5}
            maxH="260px"
            overflowY="auto"
            className="customScrollBar"
            minW="0"
          >
            {options.length > 0 ? (
              options.map((opt, idx) => {
                const isSelected = opt.value === stringValue;
                return (
                  <MenuItem
                    key={`${opt.value}-${idx}`}
                    isDisabled={opt.disabled}
                    onClick={() => {
                      if (!opt.disabled) {
                        handleSelect(opt.value);
                      }
                    }}
                    borderRadius="lg"
                    px={3}
                    py={2}
                    fontSize={resolvedFontSize}
                    fontWeight={isSelected ? "600" : "500"}
                    bg={isSelected ? selectedItemBg : "transparent"}
                    color={isSelected ? selectedItemColor : defaultText}
                    _hover={{
                      bg: isSelected ? selectedItemBg : itemHoverBg,
                    }}
                    _focus={{
                      bg: isSelected ? selectedItemBg : itemHoverBg,
                    }}
                  >
                    <Flex align="center" justify="space-between" gap={2} w="full" minW={0}>
                      <Text noOfLines={1} flex="1" textAlign="left">
                        {opt.label}
                      </Text>
                      {isSelected && (
                        <Icon as={FiCheck} boxSize={3.5} color={selectedItemColor} flexShrink={0} />
                      )}
                    </Flex>
                  </MenuItem>
                );
              })
            ) : (
              <Box px={3} py={2}>
                <Text fontSize="xs" color={mutedText}>
                  No options available
                </Text>
              </Box>
            )}
          </MenuList>
        </Portal>
      </Menu>
    </Box>
  );
};

export default AppSelect;
