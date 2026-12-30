"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Box,
  Button,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { BellIcon, CheckIcon, ChevronDownIcon } from "@chakra-ui/icons";
import { observer } from "mobx-react-lite";
import stores from "../../../../../../store/stores";
import { formatDate } from "../../../../../../component/config/utils/dateUtils";
import { paginationLimit } from "../../../../../../component/config/utils/variable";

interface Notification {
  _id: string;
  title?: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  type?: string;
  category?: string;
  eventType?: string;
  actionUrl?: string;
}

const notificationLabel = (item: Notification) =>
  String(item.category || item.eventType || item.type || "Update")
    .split(".")
    .pop()
    ?.replace(/_/g, " ") || "Update";

const NotificationComponent = observer(() => {
  const {
    dashboardStore: {
      getNotifications,
      notification,
      markAsReadNotifications,
      markAllNotificationsAsRead,
    },
  } = stores;
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState("All");
  const [page, setPage] = useState(1);
  const [notificationsList, setNotificationsList] = useState<Notification[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (pageNumber: number, reset = false) => {
    const filters: Record<string, boolean | string> = {
      Unread: false,
      Read: true,
      All: "All",
    };
    const result = await getNotifications(filters[selectedItem], pageNumber, paginationLimit);
    if (reset) {
      setNotificationsList(result?.data || []);
      setPage(1);
      return;
    }
    setNotificationsList((previous) => [...previous, ...(result?.data || [])]);
    setPage(pageNumber);
  }, [getNotifications, selectedItem]);

  useEffect(() => {
    void fetchNotifications(1, true);
  }, [fetchNotifications]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await fetchNotifications(page + 1);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    setLoadingId(id);
    try {
      await markAsReadNotifications(id);
      await fetchNotifications(1, true);
    } finally {
      setLoadingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsAsRead();
      await fetchNotifications(1, true);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationOpen = async (item: Notification) => {
    if (!item.isRead) await handleMarkAsRead(item._id);
    if (item.actionUrl) {
      setDropdownOpen(false);
      router.push(item.actionUrl);
    }
  };

  const unreadCount = Number(notification?.unreadCount || 0);
  const bellBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const bellColor = useColorModeValue("gray.700", "gray.100");
  const bellBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const bellHoverBg = useColorModeValue("blue.50", "whiteAlpha.200");
  const bellHoverColor = useColorModeValue("blue.600", "blue.300");
  const menuBg = useColorModeValue("white", "gray.900");
  const menuHeaderBg = useColorModeValue("gray.50", "gray.800");
  const menuBorderColor = useColorModeValue("gray.200", "gray.700");
  const badgeBorderColor = useColorModeValue("white", "#0A0F1C");
  const titleColor = useColorModeValue("gray.800", "white");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const unreadItemBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const readItemBg = useColorModeValue("white", "gray.900");
  const itemHoverBg = useColorModeValue("gray.50", "whiteAlpha.100");

  return (
    <Flex position="relative" justifyContent="center" alignItems="center" zIndex={9999}>
      <Menu isOpen={dropdownOpen} onClose={() => setDropdownOpen(false)} placement="bottom-end">
        <MenuButton
          as={IconButton}
          icon={<BellIcon />}
          isRound
          bg={bellBg}
          color={bellColor}
          border="1px solid"
          borderColor={bellBorder}
          fontSize="lg"
          w="38px"
          h="38px"
          minW="38px"
          _hover={{ bg: bellHoverBg, color: bellHoverColor, transform: "scale(1.04)" }}
          _active={{ transform: "scale(0.95)" }}
          transition="all 0.2s ease"
          aria-label="Notifications"
          onClick={() => setDropdownOpen((open) => !open)}
        />
        {unreadCount > 0 ? (
          <Badge
            bg="red.500"
            color="white"
            borderRadius="full"
            border="2px solid"
            borderColor={badgeBorderColor}
            position="absolute"
            top="-3px"
            right="-3px"
            minW="18px"
            h="18px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            px={1}
            fontSize="9.5px"
            fontWeight="800"
            lineHeight="1"
            pointerEvents="none"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        ) : null}
        <Portal>
          <MenuList
            py={0}
            borderRadius="2xl"
            width={{ base: "calc(100vw - 24px)", sm: "360px", md: "24rem" }}
            maxW="calc(100vw - 24px)"
            zIndex={99999}
            bg={menuBg}
            border="1px solid"
            borderColor={menuBorderColor}
            boxShadow="xl"
            overflow="hidden"
          >
            <Flex
              p={3.5}
              gap={3}
              align="center"
              justify="space-between"
              borderBottom="1px solid"
              borderColor={menuBorderColor}
              bg={menuHeaderBg}
            >
              <Box>
                <Text fontSize="md" fontWeight="bold" color={titleColor}>
                  Notifications
                </Text>
                {unreadCount > 0 ? (
                  <Text fontSize="xs" color={mutedColor}>
                    {unreadCount} unread
                  </Text>
                ) : null}
              </Box>
              <Flex align="center" gap={2}>
                {unreadCount > 0 ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    colorScheme="blue"
                    onClick={() => void handleMarkAllAsRead()}
                    isLoading={markingAll}
                  >
                    Mark all read
                  </Button>
                ) : null}
                <Menu>
                  <MenuButton fontSize="sm">
                    {selectedItem} <ChevronDownIcon />
                  </MenuButton>
                  <MenuList minW="8rem" fontSize="sm">
                    {["All", "Unread", "Read"].map((item) => (
                      <MenuItem
                        key={item}
                        justifyContent="space-between"
                        onClick={() => setSelectedItem(item)}
                        gap={6}
                      >
                        {item}
                        {selectedItem === item ? <CheckIcon fontSize="sm" /> : null}
                      </MenuItem>
                    ))}
                  </MenuList>
                </Menu>
              </Flex>
            </Flex>

            <Box maxH="22rem" overflowY="auto" className="customScrollBar">
              {notificationsList.length ? (
                <>
                  {notificationsList.map((item) => (
                    <Box key={item._id} data-notification-id={item._id} borderBottom="1px solid" borderColor={menuBorderColor} bg={item.isRead ? readItemBg : unreadItemBg}>
                    <MenuItem
                      display="flex"
                      flexDirection="column"
                      alignItems="start"
                      gap={2}
                      py={3}
                      px={{ base: 4, md: 5 }}
                      bg={item.isRead ? readItemBg : unreadItemBg}
                      _hover={{ bg: itemHoverBg }}
                      cursor={item.actionUrl ? "pointer" : "default"}
                      onClick={() => void handleNotificationOpen(item)}
                    >
                      <Box width="100%">
                        {item.title ? (
                          <Text fontSize="sm" fontWeight="800" color={titleColor}>
                            {item.title}
                          </Text>
                        ) : null}
                        <Text mt={item.title ? 1 : 0} fontSize="sm" color={mutedColor}>
                          {item.message}
                        </Text>
                        <Flex gap={2} fontSize="xs" color={mutedColor} mt={1}>
                          <Text>{formatDate(new Date(item.createdAt))}</Text>
                          <Text>-</Text>
                          <Text textTransform="capitalize">{notificationLabel(item)}</Text>
                        </Flex>
                      </Box>
                    </MenuItem>
                    {!item.isRead ? (
                      <Box px={{ base: 4, md: 5 }} pb={3}>
                        <Button type="button" size="xs" colorScheme="blue" isLoading={loadingId === item._id} onClick={() => void handleMarkAsRead(item._id)}>
                          Mark as read
                        </Button>
                      </Box>
                    ) : null}
                    </Box>
                  ))}
                  {notification?.totalPages > page ? (
                    <Flex justify="center" my={3}>
                      <Button size="sm" onClick={() => void handleLoadMore()} isLoading={loadingMore} variant="outline">
                        Load more
                      </Button>
                    </Flex>
                  ) : null}
                </>
              ) : (
                <Flex alignItems="center" justifyContent="center" py={10} px={4}>
                  <Text fontSize="sm" fontWeight="600" color="gray.500">
                    No notifications
                  </Text>
                </Flex>
              )}
            </Box>
          </MenuList>
        </Portal>
      </Menu>
    </Flex>
  );
});

export default NotificationComponent;
