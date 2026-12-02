$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$source = [Drawing.Image]::FromFile((Resolve-Path "$PSScriptRoot\..\assets\azot-orbital.png"))
$sizes = 16,20,24,32,40,48,64,96,128,256
$images = foreach ($size in $sizes) {
    $canvas = [Drawing.Bitmap]::new($size,$size)
    $graphics = [Drawing.Graphics]::FromImage($canvas)
    $graphics.InterpolationMode = 'HighQualityBicubic'
    $scale = [Math]::Min($size / $source.Width, $size / $source.Height)
    $w = [int]($scale * $source.Width)
    $h = [int]($scale * $source.Height)
    $graphics.DrawImage($source,[int](($size-$w)/2),[int](($size-$h)/2),$w,$h)
    $stream = [IO.MemoryStream]::new()
    $canvas.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
    ,$stream.ToArray()
    $stream.Dispose()
    $graphics.Dispose()
    $canvas.Dispose()
}
$source.Dispose()
$writer = [IO.BinaryWriter]::new([IO.File]::Create("$PSScriptRoot\..\build\icon.ico"))
try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$sizes.Count)
    $offset = 6 + 16 * $sizes.Count
    for ($i=0; $i -lt $sizes.Count; $i++) {
        $dim = [byte]($sizes[$i] % 256)
        $writer.Write($dim)
        $writer.Write($dim)
        $writer.Write([uint16]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$images[$i].Length)
        $writer.Write([uint32]$offset)
        $offset += $images[$i].Length
    }
    foreach ($data in $images) { $writer.Write([byte[]]$data) }
} finally { $writer.Dispose() }
