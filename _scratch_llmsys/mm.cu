// Naive vs shared-memory tiled SGEMM. Build: nvcc -O3 -o mm mm.cu
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <cuda_runtime.h>

#define TILE 32

// One thread computes one C[row][col]. Adjacent threads (threadIdx.x) read adjacent B columns:
// B loads are coalesced, but every A and B element is fetched from global memory N times.
__global__ void matmul_naive(const float* A, const float* B, float* C, int N) {
    int row = blockIdx.y * blockDim.y + threadIdx.y;
    int col = blockIdx.x * blockDim.x + threadIdx.x;
    if (row >= N || col >= N) return;
    float acc = 0.f;
    for (int k = 0; k < N; ++k) acc += A[row * N + k] * B[k * N + col];
    C[row * N + col] = acc;
}

// Each block stages a TILE x TILE tile of A and of B in shared memory, then every
// thread reuses those values TILE times. Global traffic drops by a factor of TILE.
__global__ void matmul_tiled(const float* A, const float* B, float* C, int N) {
    __shared__ float As[TILE][TILE];
    __shared__ float Bs[TILE][TILE];
    int tx = threadIdx.x, ty = threadIdx.y;
    int row = blockIdx.y * TILE + ty;
    int col = blockIdx.x * TILE + tx;
    float acc = 0.f;                                   // lives in a register
    for (int t = 0; t < N; t += TILE) {
        // cooperative, coalesced loads: consecutive tx -> consecutive addresses
        As[ty][tx] = (row < N && t + tx < N) ? A[row * N + t + tx] : 0.f;
        Bs[ty][tx] = (t + ty < N && col < N) ? B[(t + ty) * N + col] : 0.f;
        __syncthreads();                               // tile fully loaded before use
        #pragma unroll
        for (int k = 0; k < TILE; ++k) acc += As[ty][k] * Bs[k][tx];
        __syncthreads();                               // done reading before overwrite
    }
    if (row < N && col < N) C[row * N + col] = acc;
}

int main() {
    const int N = 2048;
    size_t bytes = size_t(N) * N * sizeof(float);
    std::vector<float> hA(N * N), hB(N * N), hC(N * N);
    for (auto& x : hA) x = rand() / float(RAND_MAX) - 0.5f;
    for (auto& x : hB) x = rand() / float(RAND_MAX) - 0.5f;
    float *A, *B, *C;
    cudaMalloc(&A, bytes); cudaMalloc(&B, bytes); cudaMalloc(&C, bytes);
    cudaMemcpy(A, hA.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(B, hB.data(), bytes, cudaMemcpyHostToDevice);
    dim3 block(TILE, TILE), grid((N + TILE - 1) / TILE, (N + TILE - 1) / TILE);
    cudaEvent_t s, e; cudaEventCreate(&s); cudaEventCreate(&e);
    for (int which = 0; which < 2; ++which) {
        auto run = [&] { if (which == 0) matmul_naive<<<grid, block>>>(A, B, C, N);
                         else            matmul_tiled<<<grid, block>>>(A, B, C, N); };
        run();                                         // warm-up (first launch has setup cost)
        cudaEventRecord(s);
        for (int r = 0; r < 10; ++r) run();
        cudaEventRecord(e); cudaEventSynchronize(e);
        float ms; cudaEventElapsedTime(&ms, s, e); ms /= 10;
        cudaMemcpy(hC.data(), C, bytes, cudaMemcpyDeviceToHost);
        double ref = 0; for (int k = 0; k < N; ++k) ref += hA[5 * N + k] * hB[k * N + 7];
        printf("%s: %.2f ms, %.0f GFLOP/s, C[5][7] err=%.1e\n", which ? "tiled" : "naive",
               ms, 2.0 * N * N * N / (ms * 1e6), std::fabs(ref - hC[5 * N + 7]));
    }
    cudaFree(A); cudaFree(B); cudaFree(C);
}
