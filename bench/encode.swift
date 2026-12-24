import Foundation
import VideoToolbox
import CoreVideo
import CoreGraphics
import ApplicationServices

print("screenCapture permission:", CGPreflightScreenCaptureAccess(), " accessibility:", AXIsProcessTrusted())

func bench(_ w: Int, _ h: Int, _ mbps: Int) {
    var s: VTCompressionSession?
    let spec = [kVTVideoEncoderSpecification_EnableLowLatencyRateControl: true] as CFDictionary
    let st = VTCompressionSessionCreate(allocator: nil, width: Int32(w), height: Int32(h), codecType: kCMVideoCodecType_H264,
        encoderSpecification: spec, imageBufferAttributes: nil, compressedDataAllocator: nil, outputCallback: nil, refcon: nil, compressionSessionOut: &s)
    guard st == 0, let s else { print("\(w)x\(h) create failed", st); return }
    let props: [(CFString, CFTypeRef)] = [
        (kVTCompressionPropertyKey_RealTime, kCFBooleanTrue),
        (kVTCompressionPropertyKey_AllowFrameReordering, kCFBooleanFalse),
        (kVTCompressionPropertyKey_ExpectedFrameRate, 60 as CFNumber),
        (kVTCompressionPropertyKey_AverageBitRate, (mbps * 1_000_000) as CFNumber)]
    for (k, v) in props { let r = VTSessionSetProperty(s, key: k, value: v); if r != 0 { print("prop", k, r) } }
    var hw: CFTypeRef?
    withUnsafeMutablePointer(to: &hw) { _ = VTSessionCopyProperty(s, key: kVTCompressionPropertyKey_UsingHardwareAcceleratedVideoEncoder, allocator: nil, valueOut: $0) }
    var pbs: [CVPixelBuffer] = []
    for n in 0..<8 {
        var pb: CVPixelBuffer?
        CVPixelBufferCreate(nil, w, h, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &pb)
        CVPixelBufferLockBaseAddress(pb!, [])
        let p = CVPixelBufferGetBaseAddress(pb!)!.assumingMemoryBound(to: UInt32.self), bpr = CVPixelBufferGetBytesPerRow(pb!) / 4
        for y in 0..<h { for x in 0..<w {
            let t = ((x / 5 + (y + n * 24) / 9 * 7) &* 2654435761) >> 7 & 3
            p[y * bpr + x] = t == 0 ? 0xff202020 : 0xfff4f4f4 } }
        CVPixelBufferUnlockBaseAddress(pb!, [])
        pbs.append(pb!)
    }
    let lock = NSLock(); var ms: [Double] = []; var bytes = 0; var dropped = 0
    let n = 300
    for i in 0..<n {
        let t0 = DispatchTime.now().uptimeNanoseconds
        VTCompressionSessionEncodeFrame(s, imageBuffer: pbs[i % 8], presentationTimeStamp: CMTime(value: Int64(i), timescale: 60), duration: .invalid, frameProperties: nil, infoFlagsOut: nil) { r, _, sb in
            let d = Double(DispatchTime.now().uptimeNanoseconds - t0) / 1e6
            lock.lock(); if r == 0, let sb { ms.append(d); bytes += CMSampleBufferGetTotalSampleSize(sb) } else { dropped += 1 }; lock.unlock()
        }
        usleep(16_667)
    }
    VTCompressionSessionCompleteFrames(s, untilPresentationTimeStamp: .invalid)
    ms.sort()
    guard !ms.isEmpty else { print("no output, dropped", dropped); return }
    print(String(format: "%dx%d target %dMbps hw=%@ frames=%d dropped=%d  p50=%.1fms p95=%.1fms max=%.1fms  actual=%.1fMbps", w, h, mbps, "\(hw ?? "?" as CFString)", ms.count, dropped, ms[ms.count/2], ms[Int(Double(ms.count)*0.95)], ms.last!, Double(bytes)*8/(Double(n)/60)/1e6))
}
bench(1920, 1080, 10)
bench(3840, 2160, 25)
