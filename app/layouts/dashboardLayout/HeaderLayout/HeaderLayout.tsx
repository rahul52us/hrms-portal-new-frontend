"use client";

import { Flex, useColorMode, useTheme, Box } from "@chakra-ui/react";
import HeaderNavbar from "./component/HeaderNavbar/HeaderNavbar";
import HeaderLogo from "./component/Logo/HeaderLogo";
import HeaderCompanySelector from "./component/CompanySelector/HeaderCompanySelector";
// import HeaderWorkflowSelector from "./component/WorkflowSelector/HeaderWorkflowSelector";
import { observer } from "mobx-react-lite";
import { headerHeight } from "../../../component/config/utils/variable";
import stores from "../../../store/stores";


const HeaderLayout = observer(() => {
  const { colorMode } = useColorMode();
  const theme = useTheme();
  const {
    auth: { user },
  } = stores;

  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
  const isDark = colorMode === "dark";
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const brandColor = brandScale[500] || "#2563EB";
  const accentColor = brandScale[400] || brandColor;

  return (
    <Flex
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      minH={headerHeight}
      h={headerHeight}
      px={{ base: 3, md: 5, xl: isSuperadmin ? 7 : 8 }}
      py={{ base: 2, md: 3 }}
      gap={{ base: 2, sm: 3, md: 4 }}
      bg={
        isSuperadmin
          ? isDark
            ? "rgba(13, 19, 32, 0.86)"
            : "rgba(255, 255, 255, 0.86)"
          : isDark
            ? "#0F1722"
            : "#ffffff"
      }
      backdropFilter={isSuperadmin ? "blur(14px)" : undefined}
      borderBottom={isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(226, 232, 240, 0.85)"}
      boxShadow={
        isSuperadmin
          ? isDark
            ? "0 8px 32px -12px rgba(0, 0, 0, 0.55)"
            : "0 4px 20px -10px rgba(15, 23, 42, 0.08)"
          : isDark
            ? "0 10px 40px -10px rgba(0,0,0,0.5)"
            : "0 10px 40px -10px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.02)"
      }
      color={isDark ? "#e2e8f0" : "#1e2850"}
      transition="all 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
      position="sticky"
      top="0"
      zIndex="900"
      _after={{
        content: '""',
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: isSuperadmin ? "1.5px" : "2px",
        background: isSuperadmin
          ? `linear-gradient(90deg, ${brandColor}, #7C3AED, ${accentColor})`
          : `linear-gradient(90deg, ${brandColor}, ${accentColor})`,
        opacity: isDark ? 0.75 : isSuperadmin ? 0.5 : 0.65,
        pointerEvents: "none",
      }}
    >

      <Flex flex="1" minW={0} align="center" gap={{ base: 2, md: 3 }}>
        <HeaderLogo />
        <Box display={{ base: "none", xl: "block" }}>
          <HeaderCompanySelector />
        </Box>
        {/* <HeaderWorkflowSelector /> */}
      </Flex>
      <HeaderNavbar />
    </Flex>
  );
});

export default HeaderLayout;
