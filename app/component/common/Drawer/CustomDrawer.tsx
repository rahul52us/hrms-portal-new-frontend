import {
  Box,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerOverlay,
  DrawerFooter,
  Flex,
  Text,
  Button,
  useBreakpointValue,
  useColorMode,
  useColorModeValue,
} from "@chakra-ui/react";
import { useRef } from "react";
import DrawerLoader from "../Loader/DrawerLoader";
import { MobileSheetHandle, useMobileBottomSheet } from "../MobileBottomSheet";
import stores from "../../../store/stores";

interface CustomDrawerProps {
  open: boolean;
  title?: any;
  close: () => void;
  children: React.ReactNode;
  size?: string;
  props?: any;
  width?: string | number;
  loading?: boolean;
}

const CustomDrawer: React.FC<CustomDrawerProps> = ({
  title,
  open,
  close,
  size,
  children,
  width,
  loading = false,
  props,
}) => {
  const {
    themeStore: { themeConfig },
  } = stores;

  const drawerRef = useRef<HTMLDivElement>(null);
  const { colorMode } = useColorMode();
  const isDesktop = useBreakpointValue({ base: false, md: true });
  const { drawerPlacement, drawerContentProps, sheetBodyProps } = useMobileBottomSheet();

  const headerBgColor = useColorModeValue(
    "brand.500",
    "brand.600"
  );

  const headerTextColor = "white";

  const handleCloseDrawer = () => {
    close();
  };

  return (
    <Drawer
      isOpen={open}
      placement={drawerPlacement}
      onClose={handleCloseDrawer}
      size={size ? size : "xl"}
      finalFocusRef={drawerRef}
      {...props}
    >
      <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />

      <DrawerContent
        width={width && isDesktop ? width : undefined}
        maxW={width && isDesktop ? width : undefined}
        display="flex"
        flexDirection="column"
        bg={useColorModeValue("white", "#131A26")}
        {...drawerContentProps}
      >
        {/* 🔹 HEADER */}
        <Box bg={headerBgColor} flexShrink={0}>
          <MobileSheetHandle mt={2} mb={0} />
          {title && (
            <Flex
              justify="space-between"
              align="center"
              px={4}
              py={{ base: 3, md: 4 }}
              bg={headerBgColor}
              color={headerTextColor}
              fontWeight="bold"
            >
              {typeof title === "string" ? (
                <Text fontSize={{ base: "lg", md: "xl" }}>{title}</Text>
              ) : (
                <Box>{title}</Box>
              )}

              <DrawerCloseButton
                position="relative"
                top={0}
                right={0}
                bg="whiteAlpha.200"
                color="white"
                borderRadius="full"
                w="36px"
                h="36px"
                _hover={{ bg: "whiteAlpha.300" }}
                _active={{ bg: "whiteAlpha.400" }}
              />
            </Flex>
          )}
        </Box>

        <Divider />

        {/* 🔹 BODY */}
        <DrawerBody
          flex="1"
          p={isDesktop ? "15px" : "12px"}
          pb={isDesktop ? "15px" : "max(env(safe-area-inset-bottom, 0px), 16px)"}
          {...sheetBodyProps}
        >
          <DrawerLoader loading={loading}>
            <Box>{children}</Box>
          </DrawerLoader>
        </DrawerBody>

        {/* 🔹 FOOTER */}
        <DrawerFooter borderTopWidth="1px" display="none">
          <Button colorScheme="red" w="full" onClick={handleCloseDrawer}>
            Close
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default CustomDrawer;
