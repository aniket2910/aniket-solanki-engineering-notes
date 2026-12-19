// Draws an SVG onto a transparent square PNG: swift render-icon.swift in.svg out.png 1024
// (Quick Look's thumbnails fill the background with white, which shows up as a square in the Dock.)
import AppKit

let args = CommandLine.arguments
let size = Int(args[3]) ?? 1024
guard let svg = NSImage(contentsOfFile: args[1]) else { fatalError("Cannot read \(args[1])") }
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4,
                           hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
svg.draw(in: NSRect(x: 0, y: 0, width: size, height: size))
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
