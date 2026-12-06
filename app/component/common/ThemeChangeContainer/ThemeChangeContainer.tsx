"use client"; // Only if using Next.js App Router

import { observer } from "mobx-react-lite";
import CustomDrawer from "../Drawer/CustomDrawer";
import { Box, Button, Flex, Grid, SystemStyleObject, Text, useColorModeValue } from "@chakra-ui/react";
import { FaCheck } from "react-icons/fa";
import stores from "../../../store/stores";
import { THEME_COLOR_SWATCHES } from "../../../theme/theme";
import ColorPickerComponent from "../ColorPicker/ColorPicker";

interface CustomColorBoxProps {
  color: string;
  colorName: string;
  selected: boolean;
  onClick: () => void;
}

const CustomColorBox: React.FC<CustomColorBoxProps> = ({ color, colorName, selected, onClick }) => {
  const ringColor = useColorModeValue("gray.900", "white");

  const boxStyle: SystemStyleObject = {
    width: "64px",
    height: "64px",
    backgroundColor: color,
    borderRadius: "16px",
    cursor: "pointer",
    position: "relative",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: selected ? "2px solid white" : "1px solid rgba(255,255,255,0.18)",
    boxShadow: selected ? `0 0 0 2px ${ringColor}` : "sm",
    transition: "transform 0.15s ease",
  };

  return (
    <Box display="flex" flexDir="column" alignItems="center">
      <Box sx={boxStyle} _hover={{ transform: "scale(1.05)" }} onClick={onClick}>
        {selected && <FaCheck color="white" />}
      </Box>
      <Text mt={2} fontSize="xs" fontWeight="600">
        {colorName}
      </Text>
    </Box>
  );
};

const ThemeChangeContainer: React.FC = observer(() => {
  const {
    themeStore: { themeConfig, openThemeDrawer, setOpenThemeDrawer, resetTheme, setThemeConfig },
  } = stores;

  const infoBg = useColorModeValue("#E5F6FD", "whiteAlpha.100");
  const infoText = useColorModeValue("#014361", "gray.200");
  const selectedColor = String(themeConfig?.colors?.custom?.light?.primary || "").toUpperCase();

  const handleColorSelect = (code: string) => {
    setThemeConfig("colors.custom.light.primary", code);
  };

  return (
    <CustomDrawer open={openThemeDrawer.open} close={setOpenThemeDrawer} title="Customize Theme" size="xs">
      <Flex flexDir="column">
        <Box bgColor={infoBg} borderRadius="xl" p={3} mb={5} mt={3}>
          <Text color={infoText} fontSize="sm">
            Select a theme accent palette or pick a custom brand color to apply across the portal.
          </Text>
        </Box>
        <Box>
          <ColorPickerComponent />
        </Box>
        <Box mt={5}>
          <Grid gridTemplateColumns="repeat(2, 1fr)" gap={4}>
            {THEME_COLOR_SWATCHES.map((color) => (
              <CustomColorBox
                key={color.code}
                color={color.code}
                colorName={color.name}
                selected={selectedColor === color.code}
                onClick={() => handleColorSelect(color.code)}
              />
            ))}
          </Grid>
        </Box>
        <Button mt={6} variant="outline" colorScheme="red" borderRadius="xl" onClick={resetTheme}>
          Reset Theme
        </Button>
      </Flex>
    </CustomDrawer>
  );
});

export default ThemeChangeContainer;
