import { Image } from "@chakra-ui/react"

const ImageViewer = ({url} : any) => {
  return (
    <Image src={url} alt="Uploaded document preview" maxW="100%" maxH="100%" objectFit="contain" />
  )
}

export default ImageViewer