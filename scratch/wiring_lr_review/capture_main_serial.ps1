param(
    [ValidatePattern('^COM[0-9]+$')][string]$PortName = 'COM6',
    [ValidateRange(1,30)][int]$DurationSeconds = 8,
    [Parameter(Mandatory=$true)][string]$OutputPath,
    [switch]$RunOutputTest
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Ports
$taskSerialPort = [System.IO.Ports.SerialPort]::new($PortName,115200,[System.IO.Ports.Parity]::None,8,[System.IO.Ports.StopBits]::One)
$taskSerialPort.DtrEnable = $false
$taskSerialPort.RtsEnable = $false
$taskSerialPort.ReadTimeout = 250
$taskCapture = [System.Text.StringBuilder]::new()
try {
    $taskSerialPort.Open()
    $taskSerialPort.DiscardInBuffer()
    if ($RunOutputTest) {
        # The uploaded V2 firmware accepts exactly T/t for a 500 ms test.
        # Do not send a command automatically in ordinary read-only capture.
        $taskSerialPort.Write("T`n")
    }
    $taskDeadline = [DateTime]::UtcNow.AddSeconds($DurationSeconds)
    while ([DateTime]::UtcNow -lt $taskDeadline) {
        [void]$taskCapture.Append($taskSerialPort.ReadExisting())
        Start-Sleep -Milliseconds 100
    }
    [void]$taskCapture.Append($taskSerialPort.ReadExisting())
} finally {
    if ($taskSerialPort.IsOpen) { $taskSerialPort.Close() }
    $taskSerialPort.Dispose()
}
[System.IO.File]::WriteAllText($OutputPath,$taskCapture.ToString())
$taskDisplay = $taskCapture.ToString()
if ($taskDisplay.Length -gt 6000) { $taskDisplay = $taskDisplay.Substring($taskDisplay.Length - 6000) }
Write-Output $taskDisplay
