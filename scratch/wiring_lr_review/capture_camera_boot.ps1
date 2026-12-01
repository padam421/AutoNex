param(
    [ValidatePattern('^COM[0-9]+$')][string]$PortName = 'COM6',
    [ValidateRange(15,60)][int]$CaptureSeconds = 60,
    [Parameter(Mandatory=$true)][string]$OutputPath,
    [switch]$ReleaseArduinoReader
)
$ErrorActionPreference = 'Stop'
if ($ReleaseArduinoReader) {
    $cameraReaders = @(Get-CimInstance Win32_Process -Filter "Name='serial-monitor.exe'")
    if ($cameraReaders.Count -gt 1) { throw 'Multiple serial readers found; none stopped.' }
    foreach ($cameraReader in $cameraReaders) {
        $cameraReaderParent = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $cameraReader.ParentProcessId)
        if ($cameraReader.ExecutablePath -ne 'C:\Users\Padam Kishore\AppData\Local\Arduino15\packages\builtin\tools\serial-monitor\0.15.0\serial-monitor.exe' -or $cameraReaderParent.Name -ne 'arduino-cli.exe' -or $cameraReaderParent.CommandLine -notmatch ' daemon ') {
            throw 'Unexpected serial reader identity; none stopped.'
        }
        Stop-Process -Id $cameraReader.ProcessId -ErrorAction Stop
    }
}
Add-Type -AssemblyName System.IO.Ports
$cameraPort = [System.IO.Ports.SerialPort]::new($PortName,115200,[System.IO.Ports.Parity]::None,8,[System.IO.Ports.StopBits]::One)
$cameraPort.DtrEnable = $false
$cameraPort.RtsEnable = $false
$cameraPort.ReadTimeout = 250
$cameraText = [System.Text.StringBuilder]::new()
$cameraWriter = $null
$cameraHealthSeenAt = $null
try {
    $cameraPort.Open()
    $cameraPort.DiscardInBuffer()
    $cameraWriter = [System.IO.StreamWriter]::new($OutputPath,$false,[System.Text.UTF8Encoding]::new($false))
    $cameraWriter.AutoFlush = $true
    Write-Output ('CAMERA_CAPTURE_READY: ' + $PortName + ' is open at 115200; waiting for the physical CAMERA RST button.')
    $cameraDeadline = [DateTime]::UtcNow.AddSeconds($CaptureSeconds)
    while ([DateTime]::UtcNow -lt $cameraDeadline) {
        $cameraChunk = $cameraPort.ReadExisting()
        if ($cameraChunk.Length -gt 0) {
            [void]$cameraText.Append($cameraChunk)
            $cameraWriter.Write($cameraChunk)
            $cameraAll = $cameraText.ToString()
            if ($null -eq $cameraHealthSeenAt -and $cameraAll.Contains('"firmware":"KAVACH CAM V3"') -and $cameraAll -match '"uptime_ms":\d+\}') {
                $cameraHealthSeenAt = [DateTime]::UtcNow
            }
        }
        if ($null -ne $cameraHealthSeenAt -and ([DateTime]::UtcNow - $cameraHealthSeenAt).TotalSeconds -ge 2) { break }
        Start-Sleep -Milliseconds 100
    }
    $cameraTail = $cameraPort.ReadExisting()
    if ($cameraTail.Length -gt 0) { [void]$cameraText.Append($cameraTail); $cameraWriter.Write($cameraTail) }
} finally {
    if ($cameraPort.IsOpen) { $cameraPort.Close() }
    $cameraPort.Dispose()
    if ($null -ne $cameraWriter) { $cameraWriter.Dispose() }
}
Write-Output ('CAMERA_CAPTURE_DONE: characters=' + $cameraText.Length + '; complete V3 health=' + ($null -ne $cameraHealthSeenAt))
