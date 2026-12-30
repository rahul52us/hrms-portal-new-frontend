"use client";

import {
  Box,
  Flex,
  IconButton,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FiSearch } from "react-icons/fi";
import HeaderNotification from "./HeaderNotification/HeaderNotification";
import HeaderProfile from "./HeaderProfile/HeaderProfile";
import HeaderThemeSwitch from "./HeaderThemeSwitch/HeaderThemeSwitch";
import SearchBar from "./SearchBar/SearchBar";

const HeaderNavbar = observer(() => {
  const searchModal = useDisclosure();
  const menuBtnBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const menuBtnColor = useColorModeValue("gray.700", "gray.100");
  const menuBtnBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const menuBtnHoverBg = useColorModeValue("blue.50", "whiteAlpha.200");
  const modalBg = useColorModeValue("white", "#0F172A");

  return (
    <>
      <Flex
        display="flex"
        justifyContent="flex-end"
        alignItems="center"
        width="auto"
        gap={{ base: 2, md: 3 }}
        flexShrink={0}
      >
        <IconButton
          display={{ base: "inline-flex", md: "none" }}
          aria-label="Search pages"
          icon={<FiSearch size={18} />}
          w="38px"
          h="38px"
          minW="38px"
          borderRadius="full"
          bg={menuBtnBg}
          color={menuBtnColor}
          border="1px solid"
          borderColor={menuBtnBorder}
          _hover={{ bg: menuBtnHoverBg }}
          _active={{ transform: "scale(0.95)" }}
          onClick={searchModal.onOpen}
        />
        <Box display={{ base: "none", sm: "block" }}>
          <HeaderThemeSwitch />
        </Box>
        <HeaderNotification />
        <HeaderProfile />
      </Flex>

      <Modal isOpen={searchModal.isOpen} onClose={searchModal.onClose} size="full" motionPreset="slideInBottom">
        <ModalOverlay backdropFilter="blur(6px)" bg="blackAlpha.500" />
        <ModalContent bg={modalBg} m={0} borderRadius={0}>
          <ModalHeader fontSize="md" fontWeight="800" pb={2} pr={12}>
            Quick Search
          </ModalHeader>
          <ModalCloseButton top={3} right={3} size="md" borderRadius="full" />
          <ModalBody px={4} pt={2} pb={6} onClick={(e) => {
            if ((e.target as HTMLElement)?.closest("a")) {
              searchModal.onClose();
            }
          }}>
            <SearchBar />
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
});

export default HeaderNavbar;
