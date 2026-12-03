param([long]$OwnerHandle)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
[ComImport, Guid("39E050C3-4E74-441A-8DC0-B81104DF949C"), InterfaceType(ComInterfaceType.InterfaceIsIInspectable)]
interface IUserConsentVerifierInterop {
    [PreserveSig] int RequestVerificationForWindowAsync(IntPtr hwnd, [MarshalAs(UnmanagedType.HString)] string message,
        ref Guid iid, [MarshalAs(UnmanagedType.IInspectable)] out object operation);
}
public static class AzotConsent {
    public static object Request(object factory, long hwnd) {
        // IID of IAsyncOperation<UserConsentVerificationResult>.
        Guid iid = new Guid("FD596FFD-2318-558F-9DBE-D21DF43764A5");
        object operation;
        Marshal.ThrowExceptionForHR(((IUserConsentVerifierInterop)factory).RequestVerificationForWindowAsync(
            new IntPtr(hwnd), "Déverrouiller Azot Vault", ref iid, out operation));
        return operation;
    }

    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    struct Prompt { public int size; public IntPtr owner; public string message, caption; public IntPtr banner; }
    [DllImport("credui.dll", CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int CredUIPromptForWindowsCredentialsW(ref Prompt info, int error, ref uint package,
        IntPtr input, int inputSize, out IntPtr output, out int size, IntPtr save, uint flags);
    [DllImport("credui.dll", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]
    static extern bool CredUnPackAuthenticationBufferW(uint flags, IntPtr input, int size,
        StringBuilder user, ref int users, StringBuilder domain, ref int domains, IntPtr password, ref int chars);
    [DllImport("advapi32.dll", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]
    static extern bool LogonUserW(string user, string domain, IntPtr password, int type, int provider, out IntPtr token);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hwnd);

    static void Clear(IntPtr ptr, int bytes) {
        for (int i=0; i<bytes; i++) Marshal.WriteByte(ptr,i,0);
    }
    public static string Credentials(long hwnd) {
        var prompt = new Prompt { size=Marshal.SizeOf(typeof(Prompt)), owner=new IntPtr(hwnd),
            caption="Azot Vault", message="Confirmez votre compte Windows pour accéder au coffre." };
        if (!IsWindow(prompt.owner)) return "OwnerUnavailable";
        uint package=0;
        IntPtr packed=IntPtr.Zero, password=IntPtr.Zero, token=IntPtr.Zero;
        int size=0, bytes=0;
        try {
            int status=CredUIPromptForWindowsCredentialsW(ref prompt,0,ref package,IntPtr.Zero,0,out packed,out size,IntPtr.Zero,1);
            if (status==1223) return "Canceled";
            if (status!=0) return "Error-"+status;
            int users=0, domains=0, chars=0;
            CredUnPackAuthenticationBufferW(0,packed,size,null,ref users,null,ref domains,IntPtr.Zero,ref chars);
            if (Marshal.GetLastWin32Error()!=122 || users<1 || chars<1) return "UnsupportedCredential";
            var user=new StringBuilder(users);
            var domain=new StringBuilder(Math.Max(1,domains));
            bytes=checked(chars*2);
            password=Marshal.AllocHGlobal(bytes);
            if (!CredUnPackAuthenticationBufferW(0,packed,size,user,ref users,domain,ref domains,password,ref chars))
                return "Error-"+Marshal.GetLastWin32Error();
            string account=user.ToString(), authority=domain.ToString();
            int slash=account.IndexOf((char)92);
            if (slash>=0) { authority=account.Substring(0,slash); account=account.Substring(slash+1); }
            if (!LogonUserW(account,authority.Length==0?null:authority,password,2,0,out token))
                return "LogonError-"+Marshal.GetLastWin32Error();
            using (var verified=new WindowsIdentity(token))
            using (var current=WindowsIdentity.GetCurrent())
                return current.User!=null && current.User.Equals(verified.User) ? "Verified" : "DifferentUser";
        } finally {
            if (token!=IntPtr.Zero) CloseHandle(token);
            if (password!=IntPtr.Zero) { Clear(password,bytes); Marshal.FreeHGlobal(password); }
            if (packed!=IntPtr.Zero) { Clear(packed,size); Marshal.FreeCoTaskMem(packed); }
        }
    }
}
"@
if (![AzotConsent]::IsWindow([IntPtr]::new($OwnerHandle))) { Write-Output 'Hello OwnerUnavailable'; exit 1 }
try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    Add-Type -AssemblyName System.Windows.Forms
    $verifier = [Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
    $resultType = [Windows.Security.Credentials.UI.UserConsentVerificationResult,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
    $await = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and
        $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
    } | Select-Object -First 1
    $factory = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeMarshal]::GetActivationFactory($verifier)
    $operation = [AzotConsent]::Request($factory,$OwnerHandle)
    $task = $await.MakeGenericMethod($resultType).Invoke($null,@($operation))
    while (!$task.IsCompleted) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 30 }
    $result = $task.GetAwaiter().GetResult().ToString()
} catch {
    $failure = $_.Exception.GetBaseException()
    $hr = $failure.HResult
    $result = if ($failure -is [OperationCanceledException] -or $hr -eq -2147023673) { 'Canceled' } else { 'Error-{0:X8}' -f $hr }
}
Write-Output "Hello $result"
if ($result -eq 'Verified') { exit 0 }
if ($result -eq 'Canceled') { exit 1 }
$fallback = [AzotConsent]::Credentials($OwnerHandle)
Write-Output "CredUI $fallback"
if ($fallback -ne 'Verified') { exit 1 }
