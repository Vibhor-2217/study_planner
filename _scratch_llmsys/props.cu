// Print the numbers this lesson talks about for whatever GPU you have. Build: nvcc -o props props.cu
#include <cstdio>
#include <cuda_runtime.h>

int main() {
    cudaDeviceProp p;
    cudaGetDeviceProperties(&p, 0);
    int memClockKHz = 0, busWidth = 0;
    cudaDeviceGetAttribute(&memClockKHz, cudaDevAttrMemoryClockRate, 0);
    cudaDeviceGetAttribute(&busWidth, cudaDevAttrGlobalMemoryBusWidth, 0);
    // DDR-style memory transfers twice per clock: bytes/s = 2 * clock * bus width / 8
    double bw = 2.0 * memClockKHz * 1e3 * (busWidth / 8) / 1e9;
    printf("%s (compute capability %d.%d)\n", p.name, p.major, p.minor);
    printf("SMs: %d | warp size: %d | max threads per SM: %d\n",
           p.multiProcessorCount, p.warpSize, p.maxThreadsPerMultiProcessor);
    printf("registers per SM: %d (32-bit) | shared mem per SM: %zu KB | L2: %d MB\n",
           p.regsPerMultiprocessor, p.sharedMemPerMultiprocessor / 1024, p.l2CacheSize >> 20);
    printf("global memory: %.1f GB | theoretical bandwidth: %.0f GB/s\n",
           p.totalGlobalMem / 1e9, bw);
}
