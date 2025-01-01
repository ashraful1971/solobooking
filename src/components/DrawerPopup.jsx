import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { useEffect, useState } from "@wordpress/element"

export function DrawerPopup({isOpen, onOpenChange, children}) {
  const [open, setOpen] = useState(isOpen)

  useEffect(() => {
    setOpen(isOpen)
  }, [isOpen])

  const handleChange = () => {
    setOpen(open ? false : true)
    onOpenChange(open ? false : true)
  }

  return (
    <Drawer open={open} onOpenChange={handleChange}>
      {/* <DrawerTrigger asChild>
        <Button variant="outline">Edit Profile</Button>
      </DrawerTrigger> */}
      <DrawerContent className="sb-w-full lg:sb-w-1/2 sb-m-auto sb-p-4">
        {children}
      </DrawerContent>
    </Drawer>
  )
}
