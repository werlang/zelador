#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <shellapi.h>

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, PWSTR lpCmdLine, int nCmdShow) {
    (void)hInstance;
    (void)hPrevInstance;
    (void)lpCmdLine;
    (void)nCmdShow;

    wchar_t exePath[MAX_PATH];
    DWORD len = GetModuleFileNameW(NULL, exePath, MAX_PATH);
    if (len == 0 || len >= MAX_PATH) {
        return 1;
    }

    // Strip executable filename to get root directory
    wchar_t *lastSlash = NULL;
    for (wchar_t *p = exePath; *p; ++p) {
        if (*p == L'\\' || *p == L'/') {
            lastSlash = p;
        }
    }
    if (!lastSlash) {
        return 1;
    }
    *lastSlash = L'\0';

    wchar_t cmdPath[MAX_PATH];
    if (lstrlenW(exePath) + lstrlenW(L"\\bin\\Zelador.cmd") + 1 > MAX_PATH) {
        return 1;
    }
    lstrcpyW(cmdPath, exePath);
    lstrcatW(cmdPath, L"\\bin\\Zelador.cmd");

    HINSTANCE res = ShellExecuteW(NULL, L"open", cmdPath, NULL, exePath, SW_HIDE);
    return ((INT_PTR)res > 32) ? 0 : 1;
}
