!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!define MUI_BGCOLOR "050507"
!define MUI_TEXTCOLOR "EEEEF2"
InstProgressFlags smooth

!macro customWelcomePage
  Page custom AzotWelcome
!macroend

!ifndef BUILD_UNINSTALLER
Function AzotWelcome
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  SetCtlColors $0 EEEEF2 050507
  ${NSD_CreateLabel} 12u 30u 260u 20u "Azot Browser 1.1"
  Pop $1
  CreateFont $2 "Segoe UI" 16 600
  SendMessage $1 ${WM_SETFONT} $2 1
  SetCtlColors $1 EEEEF2 050507
  ${NSD_CreateLabel} 12u 62u 260u 20u "Axel LEFEBVRE"
  Pop $1
  SetCtlColors $1 AAAAAF 050507
  System::Call 'user32::AnimateWindow(p $0, i 160, i 0x40001)'
  nsDialogs::Show
FunctionEnd
!endif

!macro customInstall
  CreateShortcut "$SMPROGRAMS\Désinstaller Azot.lnk" "$INSTDIR\${UNINSTALL_FILENAME}"
!macroend

!macro customUnInstall
  Delete "$SMPROGRAMS\Désinstaller Azot.lnk"
!macroend
