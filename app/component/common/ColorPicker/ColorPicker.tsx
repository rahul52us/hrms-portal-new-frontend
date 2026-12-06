'use client';
import { useState } from "react";
import { ChromePicker, ColorResult } from "react-color";
import { Button, useDisclosure, Box } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import stores from "../../../store/stores";
import theme from "../../../theme/theme";

const ColorPickerComponent = observer(() => {
  const {
    themeStore: { themeConfig, setThemeConfig },
  } = stores;
  const { isOpen, onOpen, onClose } = useDisclosure();
  const currentPrimary = themeConfig?.colors?.custom?.light?.primary || "#1E90FF";
  const [color, setColor] = useState(currentPrimary);

  const handleColorChange = (newColor: ColorResult) => {
    setColor(newColor.hex);
    theme.colors.custom.light.primary = newColor.hex;
    setThemeConfig("colors.custom.light.primary", newColor.hex);
  };

  const pickerStyles = {
    default: {
      picker: {
        boxShadow: "0 2px 5px rgba(0, 0, 0, 0.15)",
        borderRadius: "10px",
        background: "#fff",
        border: "1px solid #ccc",
        zIndex: "999",
      },
    },
  };

  return (
    <>
      <Button
        onClick={isOpen ? onClose : onOpen}
        colorScheme="brand"
        size="sm"
        borderRadius="xl"
        fontWeight="600"
      >
        Custom Color
      </Button>
      {isOpen && (
        <Box position="absolute" zIndex={999}>
          <ChromePicker
            color={color}
            onChange={handleColorChange}
            disableAlpha
            styles={pickerStyles}
          />
        </Box>
      )}
    </>
  );
});

export default ColorPickerComponent;
