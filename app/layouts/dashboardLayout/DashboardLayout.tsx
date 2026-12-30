'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { observer } from 'mobx-react-lite';
import { Box, Spinner, useTheme, useColorModeValue } from '@chakra-ui/react';
import styled from 'styled-components';
import stores from '../../store/stores';
// import { authenticastion } from '../../config/utils/routes';
import SidebarLayout from './SidebarLayout/SidebarLayout';
import HeaderLayout from './HeaderLayout/HeaderLayout';
// import PermissionDeniedPage from '../../component/common/Loader/PermissionDeniedPage';
import { headerHeight, mediumSidebarWidth, sidebarWidth } from '../../component/config/utils/variable';
import ThemeChangeContainer from '../../component/common/ThemeChangeContainer/ThemeChangeContainer';
import PageLoader from '../../component/common/Loader/PageLoader';
import MobileBottomNav from './component/MobileBottomNav';
import SuperadminMobileShell from '../../component/superadmin/mobile/SuperadminMobileShell';
import HrAdminMobileShell from '../../component/hradmin/mobile/HrAdminMobileShell';
import { useIsMobileAppViewport } from '../../component/superadmin/mobile/useSuperadminMobile';


const DashboardLayout = observer(({ children }: { children: React.ReactNode }) => {
  const {
    auth: { user, company, sessionReady },
    dashboardStore : {getMasterData},
    layout: { fullScreenMode, mediumScreenMode, isCallapse, openMobileSideDrawer, setOpenMobileSideDrawer },
    themeStore: { themeConfig },
  } = stores;
  const [hasMounted, setHasMounted] = useState(false);
  const isMobileAppViewport = useIsMobileAppViewport();
  const router = useRouter();
  const pathname = usePathname();
  const theme = useTheme();
  const sidebarOffset = isCallapse ? mediumSidebarWidth : sidebarWidth;
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;

  const closeDrawerModel = () => {
    setOpenMobileSideDrawer(false);
  };

  const isSuperadmin = String(user?.role || '').trim().toLowerCase() === 'superadmin';
  const isHrAdmin = String(user?.role || '').trim().toLowerCase() === 'hradmin';
  const customDarkBg = themeConfig.colors?.custom?.dark?.primary;
  const pageBgColor = useColorModeValue(
    "#F1F5F9",
    customDarkBg && customDarkBg !== "#1A202C" ? customDarkBg : "#060A14"
  );
  const headerSurfaceBg = useColorModeValue(
    "rgba(255, 255, 255, 0.88)",
    "rgba(10, 15, 28, 0.88)"
  );

  const handleSidebarItemClick = (item: any) => {
    if (!item.children || item.url) {
      localStorage.setItem('activeComponentName', item.id);
    }
  };

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (hasMounted && sessionReady && !user) {
      router.replace('/login');
    }
  }, [hasMounted, router, sessionReady, user]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0 });
    }
  }, [pathname]);

  useEffect(() => {
    if (user && company && user.role !== 'superadmin') {
      getMasterData().catch(() => undefined);
    }
  }, [user, company, getMasterData]);

  if (!hasMounted || !sessionReady) {
    return (
      <PageLoader loading={true}>
        <Spinner />
      </PageLoader>
    );
  }

  return user ? (
    isSuperadmin && isMobileAppViewport ? (
      <SuperadminMobileShell>{children}</SuperadminMobileShell>
    ) : isHrAdmin && isMobileAppViewport ? (
      <HrAdminMobileShell>{children}</HrAdminMobileShell>
    ) : (
    <Box bg={pageBgColor} minH="100dvh">
      <MainContainer>
        <Box ref={sidebarRef}>
          <SidebarLayout
            onItemClick={handleSidebarItemClick}
            isCollapsed={isCallapse}
            onLeafItemClick={handleSidebarItemClick}
            openMobileSideDrawer={openMobileSideDrawer}
            setOpenMobileSideDrawer={closeDrawerModel}
          />
        </Box>
        <Container $sidebarOffset={sidebarOffset}>
          <HeaderContainer
            $sidebarOffset={sidebarOffset}
            $backgroundColor={brandScale[500] || themeConfig.colors.custom.light.primary}
            $headerBg={headerSurfaceBg}
            $glass={true}
          >
            <HeaderLayout />
          </HeaderContainer>
          <ContentContainer
            $isSuperadmin={isSuperadmin}
            className={
              fullScreenMode ? 'fullscreen' : mediumScreenMode ? 'mediumScreen' : ''
            }
          >
            {children}
          </ContentContainer>
        </Container>
      </MainContainer>
      <MobileBottomNav />
      <ThemeChangeContainer />
    </Box>
    )
  ) : (
    <PageLoader loading={true}>
      <Spinner />
    </PageLoader>
  );
});

export default DashboardLayout;

const MainContainer = styled.div`
  display: flex;
  width: 100%;
  min-height: 100dvh;
  transition: all 0.3s ease-in-out;
  overflow-x: hidden;
`;

const Container = styled.div<{
  $sidebarOffset: string;
}>`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  width: 100%;
  margin-left: 0px;
  transition: margin-left 0.3s ease-in-out, width 0.3s ease-in-out;

  @media (min-width: 1280px) {
    width: ${({ $sidebarOffset }) => `calc(100% - ${$sidebarOffset})`};
    margin-left: ${({ $sidebarOffset }) => $sidebarOffset};
  }
`;

/* ── Only this component changed ── */
const HeaderContainer = styled.div<{
  $backgroundColor: string;
  $sidebarOffset: string;
  $headerBg: string;
  $glass?: boolean;
}>`
  z-index: 900;
  height: calc(${headerHeight} + var(--safe-area-top, env(safe-area-inset-top, 0px)));
  padding-top: var(--safe-area-top, env(safe-area-inset-top, 0px));
  position: fixed;
  top: 0;
  right: 0;
  left: 0px;
  transition: left 0.3s ease-in-out;
  background: ${({ $headerBg }) => $headerBg};
  backdrop-filter: ${({ $glass }) => ($glass ? 'blur(14px)' : 'none')};
  -webkit-backdrop-filter: ${({ $glass }) => ($glass ? 'blur(14px)' : 'none')};

  @media (min-width: 1280px) {
    left: ${({ $sidebarOffset }) => $sidebarOffset};
  }

  animation: navbarSlideIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;

  @keyframes navbarSlideIn {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const ContentContainer = styled.div<{ $isSuperadmin?: boolean }>`
  padding: 12px 12px;
  padding-bottom: calc(82px + max(env(safe-area-inset-bottom, 0px), 12px));
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: hidden;
  min-height: calc(100dvh - (${headerHeight} + var(--safe-area-top, env(safe-area-inset-top, 0px))));
  transition: all 0.3s ease-in-out;
  margin-top: calc(${headerHeight} + var(--safe-area-top, env(safe-area-inset-top, 0px)));
  box-sizing: border-box;

  @media (min-width: 768px) {
    padding: 14px 16px;
    padding-bottom: calc(84px + max(env(safe-area-inset-bottom, 0px), 14px));
  }

  @media (min-width: 1280px) {
    padding: 14px 18px;
    padding-bottom: 24px;
  }
`;
