'use client'
import { Box, Button, Flex, Icon, Text, VStack, useColorMode, useTheme } from "@chakra-ui/react";
import { FaExclamationTriangle, FaHome } from "react-icons/fa";
import { useRouter } from "next/navigation";
import { dashboard } from "../../../config/utils/routes";

  const PermissionDeniedPage = ({
    onClick,
    title = "Permission Denied", // Default title
    subTitle = "You do not have permission to access this page.", // Default subtitle
    btnText = "Go to Home", // Default button text
    show = true,
    children,
  }: {
    onClick?: () => void;
    title?: string;
    subTitle?: string;
    btnText?: string;
    show?: boolean;
    children?: React.ReactNode;
  }) => {
    const router = useRouter();
    const { colorMode } = useColorMode();
    const theme = useTheme();
    const isDarkMode = colorMode === "dark";

    return show ? (
      <Flex
        direction="column"
        align="center"
        justify="center"
        minH="75vh"
        textAlign="center"
        px={4}
      >
        <Box
          bg={isDarkMode ? theme.colors.gray[800] : theme.colors.white}
          maxW="xl"
          w="full"
          p={{ base: 6, md: 10 }}
          borderRadius="2xl"
          borderWidth="1px"
          borderColor={isDarkMode ? "whiteAlpha.100" : "gray.200"}
          boxShadow="lg"
        >
          <Flex
            mx="auto"
            mb={5}
            w="76px"
            h="76px"
            borderRadius="2xl"
            align="center"
            justify="center"
            bg={isDarkMode ? "rgba(249, 115, 22, 0.16)" : "orange.50"}
          >
            <Icon
              as={FaExclamationTriangle}
              boxSize={9}
              color={isDarkMode ? theme.colors.orange[300] : theme.colors.orange[500]}
            />
          </Flex>

          <VStack spacing={4}>
            <Text
              fontSize={{ base: "2xl", md: "3xl" }}
              color={isDarkMode ? theme.colors.gray[200] : theme.colors.gray[800]}
              fontWeight="bold"
            >
              {title}
            </Text>

            <Text
              fontSize={{ base: "md", md: "lg" }}
              color={isDarkMode ? theme.colors.gray[400] : theme.colors.gray[600]}
              px={4}
            >
              {subTitle}
            </Text>

            <Button
              leftIcon={<FaHome />}
              colorScheme="teal"
              variant="solid"
              onClick={() => {
                if (onClick) {
                  onClick();
                } else {
                  router.push(dashboard.home);
                }
              }}
              size="lg"
              borderRadius="full"
              _hover={{
                bg: isDarkMode ? theme.colors.teal[500] : theme.colors.teal[600],
              }}
              _active={{
                bg: isDarkMode ? theme.colors.teal[600] : theme.colors.teal[700],
              }}
            >
              {btnText}
            </Button>
          </VStack>
        </Box>
      </Flex>
    ) : (
      children
    );
  };

  export default PermissionDeniedPage;