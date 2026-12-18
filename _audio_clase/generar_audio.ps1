$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voces = $s.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name + " | " + $_.VoiceInfo.Culture.Name }
$voces | Out-File -Encoding UTF8 (Join-Path $dir "voces.txt")
$es = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like "es-*" } | Select-Object -First 1
if ($es) { $s.SelectVoice($es.VoiceInfo.Name) }
$s.Rate = 0
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
Get-Content -Encoding UTF8 (Join-Path $dir "frases.txt") | Where-Object { $_.Trim() -ne "" } | ForEach-Object {
  $p = $_.Split("|", 2)
  $s.SetOutputToWaveFile((Join-Path $dir ($p[0] + ".wav")), $fmt)
  $s.Speak($p[1])
}
$s.SetOutputToNull()
"ok " + (Get-Date) | Out-File -Encoding UTF8 (Join-Path $dir "listo.txt")
