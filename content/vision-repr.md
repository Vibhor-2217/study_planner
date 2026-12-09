# Vision and representation learning: map of the track
<!-- mins: 10 | tags: vision, representation, overview, map -->

> [!TLDR]
> Computer vision turns millions of raw pixel values into a compact vector (a **representation**) that a small head can read off: a class, a box, a mask, a caption match. This track covers the backbones that compute representations (CNNs, ViTs), the heads that use them (detection, segmentation), the training signals that shape them (labels, metric losses, self-supervision, language), how to evaluate them, and the same ideas applied to graphs, audio, video and 3D.

## The problem

A 224×224 colour image is \( 224 \times 224 \times 3 = 150{,}528 \) numbers. Move the camera one pixel and nearly every number changes, yet the answer ("dog") does not. Dim the lights and every number drops, yet the answer stays the same.

So the raw pixels are a terrible coordinate system for meaning. The job of a vision model is to find a better one: a vector where "same thing" means "nearby" and "different thing" means "far away", whatever the lighting, pose or background.

## The intuition

Every modern vision system has the same shape: a heavy **backbone** turns the input into features, and a light **head** turns features into the task output. Most of the intelligence (and almost all of the compute and data) goes into the backbone.

```diagram
{"type":"flow","title":"Backbone + head: the universal pattern","nodes":[
 {"id":"x","label":"Image","sub":"3×224×224","kind":"tensor","col":0,"row":1},
 {"id":"b","label":"Backbone","sub":"CNN or ViT","col":1,"row":1,"hl":true},
 {"id":"c","label":"Class head","sub":"linear + softmax","col":2,"row":0},
 {"id":"d","label":"Detection head","sub":"boxes + classes","col":2,"row":1},
 {"id":"s","label":"Segmentation head","sub":"per-pixel mask","col":2,"row":2},
 {"id":"e","label":"Embedding","sub":"retrieval, CLIP","kind":"tensor","col":1,"row":2}],
 "edges":[{"from":"x","to":"b"},{"from":"b","to":"c","label":"global vector"},{"from":"b","to":"d","label":"feature maps"},{"from":"b","to":"s"},{"from":"b","to":"e","style":"dashed"}],
 "caption":"One backbone, many cheap heads: a good representation is reusable across tasks."}
```

> [!ANALOGY]
> The backbone is a translator that turns a foreign language (pixels) into plain English (features). Once you have the English, answering questions about it (classify, locate, outline) is easy. Most of this track is about training a better translator.

## How it works

Formally a backbone is a function with parameters \( \theta \):

$$
f_\theta : \mathbb{R}^{3 \times H \times W} \rightarrow \mathbb{R}^{d}, \qquad \hat{y} = \operatorname{softmax}\big(W f_\theta(x) + b\big)
$$

Here \( x \) is the image with 3 colour channels, height \( H \) and width \( W \); \( d \) is the feature dimension (2048 for ResNet-50, 768 for ViT-B); \( W \) and \( b \) are a linear head's weights and bias; \( \hat{y} \) is the vector of class probabilities.

Two properties make a representation good. **Invariance**: for a nuisance transformation \( g \) (crop, colour jitter), \( f(g \cdot x) \approx f(x) \). **Equivariance**: for transformations you care about, the features move predictably, \( f(g \cdot x) = g' \cdot f(x) \). A convolution is translation-equivariant: shift the input and the feature map shifts by the same amount.

The track follows the history of how we got good \( f_\theta \):

| Era | Training signal | Landmark |
|---|---|---|
| 2012–2019 | Human labels (ImageNet) | AlexNet, ResNet, EfficientNet |
| 2018–2022 | The data itself (self-supervision) | SimCLR, MoCo, BYOL, DINO, MAE |
| 2021– | Paired text (language supervision) | CLIP, SigLIP |
| 2023– | All of the above at scale: foundation encoders | DINOv2/v3, SigLIP 2, SAM 1–3 |

```diagram
{"type":"mindmap","center":"Vision & representations","branches":[
 {"label":"Backbones","items":["CNNs: AlexNet → ConvNeXt","ViT, DeiT, Swin","MobileNet, INT8"]},
 {"label":"Dense tasks","items":["Detection: R-CNN, YOLO","DETR (set prediction)","Segmentation, SAM"]},
 {"label":"Training signals","items":["Labels + recipes","Metric learning","SSL: SimCLR → DINO → MAE","Language: CLIP, SigLIP"],"hl":true},
 {"label":"Evaluation","items":["Linear probe","kNN","Fine-tuning"]},
 {"label":"Other modalities","items":["Graphs: GNNs","Audio: CTC, Whisper","Video","3D: NeRF, 3DGS"]}]}
```

## Worked example: why structure matters

Suppose you feed the raw image into a fully connected layer with 1000 hidden units. That one layer has \( 150{,}528 \times 1000 \approx 150 \) million weights, and it has to learn separately that a cat in the top-left and a cat in the bottom-right are the same thing.

A 3×3 convolution from 3 to 64 channels has \( 3 \cdot 3 \cdot 3 \cdot 64 + 64 = 1{,}792 \) parameters, reused at every position. That is about 84,000 times fewer, and translation equivariance comes for free. This built-in assumption is called an **inductive bias**. Much of this track is a negotiation between inductive bias (needs less data) and flexibility (wins with more data).

> [!TRY]
> Count parameters and see the inductive-bias gap yourself (NumPy only).
>
> ```python
> import numpy as np
>
> H, W, C = 224, 224, 3
> n_inputs = H * W * C
> dense_params = n_inputs * 1000 + 1000          # one dense layer to 1000 units
> conv_params = 3 * 3 * C * 64 + 64              # one 3x3 conv to 64 channels
> print(f"inputs={n_inputs:,} dense={dense_params:,} conv={conv_params:,}")
> print(f"ratio = {dense_params / conv_params:,.0f}x")
>
> # Translation equivariance of convolution in 1-D: shift in -> shift out
> x = np.zeros(12); x[3] = 1.0                    # a 'feature' at position 3
> k = np.array([1.0, 2.0, 1.0])                   # a small kernel
> y = np.convolve(x, k, mode="same")
> y_shift = np.convolve(np.roll(x, 4), k, mode="same")
> print(np.allclose(np.roll(y, 4), y_shift))      # True: conv(shift(x)) == shift(conv(x))
> ```

> [!KEY]
> A representation is judged by how little extra work it takes to solve new tasks with it. "Linear probe accuracy", "kNN accuracy" and "fine-tuning accuracy" (a later lesson) are three ways of measuring that.

> [!PITFALL]
> "Vision = classification" is outdated. In 2026 the dominant use of vision backbones is as the eyes of other systems: the image encoder inside a VLM, the features behind a detector, the embeddings in a retrieval index. Learn the backbone and the training signal, not just the classifier.

> [!DEEP] Where the field is in late 2026
> Three trends define the frontier.
>
> **Convergence on the ViT backbone.** Transformers on patches now dominate large-scale vision because they scale smoothly with data and share tooling with LLMs. CNNs remain strong at small to medium scale and on edge devices (ConvNeXt, MobileNetV4, YOLO-family detectors).
>
> **Frozen foundation encoders.** Self-supervised encoders such as DINOv2 (Oquab et al., 2023) and DINOv3 (Siméoni et al., 2025; a 7B-parameter ViT trained on 1.7B curated images with "Gram anchoring" to keep dense patch features sharp) produce features good enough to use frozen for classification, depth, segmentation and retrieval. Language-supervised encoders (CLIP 2021, SigLIP 2023, SigLIP 2 in 2025) are the default vision towers of VLMs.
>
> **Promptable, open-vocabulary models.** SAM (2023) made segmentation promptable with clicks and boxes; SAM 2 (2024) extended it to video; SAM 3 (Meta, November 2025) segments and tracks every instance of a concept given a short noun phrase or image exemplar ("Promptable Concept Segmentation").
>
> A useful lens: the "Platonic Representation Hypothesis" (Huh et al., ICML 2024) argues that as models get larger and are trained on more data, representations from different architectures and even different modalities become more aligned, converging toward a shared statistical model of the world. Whether or not it is literally true, it explains why one good encoder transfers to so many tasks.

> [!REMEMBER]
> - Backbone computes features; heads are cheap; the training signal shapes the backbone.
> - Inductive bias (convolution) saves data; flexibility (attention) wins at scale.
> - Training signals evolved: labels → self-supervision → language → all at scale.

### Interview angle

"What makes a good image representation?" Answer: invariant to nuisances, equivariant where structure matters, linearly separable for the classes you care about, and transferable to dense tasks. Then name how you would measure it (linear probe, kNN, fine-tuning, dense probes).

### Check yourself
- Why are raw pixels a bad representation? :: Small nuisance changes (shift, lighting) change almost every pixel value while the meaning stays the same, so distances in pixel space do not reflect semantics.
- What is the backbone/head split? :: A heavy backbone computes reusable features; light task-specific heads map features to classes, boxes, masks or embeddings.
- Define invariance and equivariance for a feature map. :: Invariance: f(gx) ≈ f(x) for nuisance g. Equivariance: f(gx) = g'f(x); e.g. convolution shifts its output when the input shifts.
- What is an inductive bias, with a vision example? :: A built-in assumption that reduces what must be learned; convolution assumes locality and weight sharing across positions.

### Flashcards
- Representation :: A learned feature vector where semantic similarity becomes geometric closeness and tasks become easy (often linear).
- Backbone vs head :: Backbone = heavy feature extractor (ResNet, ViT); head = light task layer (classifier, box regressor, mask decoder).
- Translation equivariance :: Shifting the input shifts a conv layer's output by the same amount; weight sharing makes this automatic.
- Four eras of vision training signals :: Human labels (2012), self-supervision (2018–22), language pairs (2021–), foundation encoders at scale (2023–).
- DINOv3 (2025) :: Meta's 7B self-supervised ViT trained on 1.7B images; Gram anchoring keeps dense features high quality.
- SAM 3 (2025) :: Segment Anything with Concepts: segments and tracks all instances matching a noun phrase or image exemplar.

# CNN architecture evolution: AlexNet to ConvNeXt
<!-- mins: 16 | tags: cnn, resnet, efficientnet, convnext, architecture -->

> [!TLDR]
> Ten years of ImageNet CNNs can be told as five ideas: train big nets on GPUs with ReLU (AlexNet 2012), stack small 3×3 filters (VGG 2014), use cheap 1×1 bottlenecks and parallel branches (Inception 2014), add identity shortcuts so depth stops hurting (ResNet 2015), and scale depth, width and resolution together (EfficientNet 2019). ConvNeXt (2022) then showed a plain ResNet, modernised with Transformer-era design choices, matches Vision Transformers.

## The problem

Deeper networks should be at least as good as shallow ones: the extra layers could just learn the identity. In practice, before 2015, a 56-layer plain CNN had **higher training error** than a 20-layer one (He et al., 2015). That is not overfitting; it is an optimisation failure. Each architecture in this lesson removed one obstacle to making CNNs bigger and better.

## The intuition

```diagram
{"type":"timeline","title":"Default ImageNet backbones by era","lanes":["AlexNet","VGG","GoogLeNet","ResNet","EfficientNet","ViT","ConvNeXt"],"unit":"years after 2012","max":12,"tick":2,"spans":[
 {"lane":"AlexNet","start":0,"end":2,"label":"ReLU, GPUs"},
 {"lane":"VGG","start":2,"end":4,"label":"3×3 stacks"},
 {"lane":"GoogLeNet","start":2,"end":4,"label":"1×1 + branches"},
 {"lane":"ResNet","start":3,"end":9,"label":"residual shortcuts","hl":true},
 {"lane":"EfficientNet","start":7,"end":10,"label":"compound scaling"},
 {"lane":"ViT","start":8,"end":12,"label":"patches + attention"},
 {"lane":"ConvNeXt","start":10,"end":12,"label":"modern CNN"}],
 "caption":"ResNet's run as the default backbone was the longest; its residual idea lives inside every later model, including ViTs."}
```

> [!ANALOGY]
> A residual block is an editor, not an author. Instead of rewriting the whole document at every layer, each layer writes small corrections in the margin (\( F(x) \)) on top of the text it received (\( x \)). If a layer has nothing useful to add, it can write nothing, and the document passes through unchanged.

## How it works

**Convolution output size.** For input size \( n \), kernel \( k \), padding \( p \), stride \( s \):

$$
n_{\text{out}} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1
$$

A conv layer with \( C_{\text{in}} \) input and \( C_{\text{out}} \) output channels has \( k^2 C_{\text{in}} C_{\text{out}} \) weights (plus \( C_{\text{out}} \) biases).

**AlexNet** (Krizhevsky, Sutskever, Hinton, "ImageNet Classification with Deep Convolutional Neural Networks", 2012): 8 layers, ~60M parameters, ReLU instead of tanh (several times faster training), dropout, data augmentation, trained on two GPUs. Top-5 error 15.3% vs 26.2% for the runner-up.

**VGG** (Simonyan and Zisserman, "Very Deep Convolutional Networks for Large-Scale Image Recognition", 2014): only 3×3 convs, 16–19 layers. Two stacked 3×3 layers see a 5×5 region with \( 2 \cdot 9C^2 = 18C^2 \) weights instead of \( 25C^2 \), and with an extra non-linearity. VGG-16 has ~138M parameters, most of them in the fully connected layers.

**GoogLeNet / Inception** (Szegedy et al., "Going Deeper with Convolutions", 2014): parallel 1×1, 3×3, 5×5 and pooling branches, concatenated. 1×1 convs first **reduce channels** so the expensive branches are cheap. 22 layers but only ~7M parameters; won ILSVRC 2014 (6.7% top-5).

**ResNet** (He, Zhang, Ren, Sun, "Deep Residual Learning for Image Recognition", 2015): each block computes

$$
y = x + F(x; W), \qquad \frac{\partial y}{\partial x} = I + \frac{\partial F}{\partial x}
$$

where \( x \) is the block input, \( F \) is a small stack of conv–BN–ReLU layers with weights \( W \), and \( I \) is the identity. The \( I \) term means gradients reach early layers even when \( \partial F / \partial x \) is small. ResNet-152 won ILSVRC 2015 at 3.6% top-5; ResNet-50 (25.6M params, ~4 GFLOPs) became the default backbone for five years.

```diagram
{"type":"stack","title":"ResNet-50 bottleneck block","layers":[
 {"label":"ReLU( x + F(x) )","sub":"add, then activate","tag":"out","hl":true},
 {"label":"1×1 conv 64 → 256 + BN","sub":"expand"},
 {"label":"3×3 conv 64 → 64 + BN + ReLU","sub":"spatial mixing"},
 {"label":"1×1 conv 256 → 64 + BN + ReLU","sub":"reduce"},
 {"label":"x  (256 channels)","sub":"identity shortcut","tag":"in"}],
 "side":[{"label":"F(x): residual branch","from":1,"to":3}]}
```

**EfficientNet** (Tan and Le, "EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks", 2019): scale depth \( d \), width \( w \) and resolution \( r \) together with one knob \( \phi \):

$$
d = \alpha^{\phi},\quad w = \beta^{\phi},\quad r = \gamma^{\phi},\qquad \alpha \cdot \beta^{2} \cdot \gamma^{2} \approx 2
$$

FLOPs grow linearly in depth but quadratically in width and resolution, so the constraint means each step of \( \phi \) roughly doubles FLOPs. Grid search on the small base model gave \( \alpha = 1.2, \beta = 1.1, \gamma = 1.15 \). The base network (B0) was found by neural architecture search and uses MBConv blocks (MobileNetV2 inverted residuals plus squeeze-and-excitation).

**ConvNeXt** (Liu et al., "A ConvNet for the 2020s", 2022) started from ResNet-50 and applied Swin-Transformer-era choices one at a time: AdamW and a modern augmentation recipe, stage ratio 3:3:9:3, a 4×4 stride-4 "patchify" stem, depthwise convs, inverted bottleneck, 7×7 kernels, GELU, fewer norms and activations, LayerNorm instead of BatchNorm, separate downsampling layers.

```diagram
{"type":"bars","title":"Modernising ResNet-50 into ConvNeXt-T (ImageNet top-1)","unit":"%","items":[
 {"label":"ResNet-50, 2015 recipe","value":76.1},
 {"label":"+ modern training recipe","value":78.8,"hl":true},
 {"label":"+ macro design (stages, stem)","value":79.5},
 {"label":"+ depthwise, inverted, 7×7","value":80.6},
 {"label":"+ micro design (GELU, LN, ...)","value":82.0}],
 "caption":"The training recipe alone was worth 2.7 points: compare architectures only under the same recipe."}
```

## Worked example: why the bottleneck is cheap

At 256 channels, two plain 3×3 convs (the "basic block") cost \( 2 \times 9 \times 256 \times 256 = 1{,}179{,}648 \) weights.

The bottleneck block costs \( 256 \cdot 64 + 9 \cdot 64 \cdot 64 + 64 \cdot 256 = 16{,}384 + 36{,}864 + 16{,}384 = 69{,}632 \) weights: about 17 times fewer, which is how ResNet-50 can have 50 layers with only 25.6M parameters.

Output size check: a 224 input through ResNet's 7×7 stride-2 stem with padding 3 gives \( \lfloor (224 + 6 - 7)/2 \rfloor + 1 = 112 \), then a 3×3 stride-2 max-pool gives 56. Four stages at strides 4, 8, 16, 32 end at 7×7×2048, which global average pooling turns into a 2048-d vector.

## In code

```python
import torch
import torch.nn as nn

class Bottleneck(nn.Module):
    """ResNet-50 style block: 1x1 reduce -> 3x3 -> 1x1 expand, plus shortcut."""
    def __init__(self, c_in, c_mid, stride=1):
        super().__init__()
        c_out = 4 * c_mid
        self.f = nn.Sequential(
            nn.Conv2d(c_in, c_mid, 1, bias=False), nn.BatchNorm2d(c_mid), nn.ReLU(inplace=True),
            nn.Conv2d(c_mid, c_mid, 3, stride=stride, padding=1, bias=False), nn.BatchNorm2d(c_mid), nn.ReLU(inplace=True),
            nn.Conv2d(c_mid, c_out, 1, bias=False), nn.BatchNorm2d(c_out),
        )
        nn.init.zeros_(self.f[-1].weight)       # zero-init last BN gamma: block starts as identity
        self.short = nn.Identity()
        if stride != 1 or c_in != c_out:         # projection shortcut when shapes change
            self.short = nn.Sequential(nn.Conv2d(c_in, c_out, 1, stride=stride, bias=False), nn.BatchNorm2d(c_out))

    def forward(self, x):                        # x: (B, c_in, H, W)
        return torch.relu(self.f(x) + self.short(x))   # (B, 4*c_mid, H/stride, W/stride)

x = torch.randn(2, 256, 56, 56)                 # (B, C, H, W)
blk = Bottleneck(256, 64)
print(blk(x).shape, sum(p.numel() for p in blk.parameters()))  # (2, 256, 56, 56), 70400 incl. BN
```

> [!TRY]
> Receptive field and parameter calculator (pure Python, runs anywhere). Change the layer list to explore VGG vs a single big kernel.
>
> ```python
> def receptive_field(layers):
>     """layers: list of (kernel, stride). Returns RF size and cumulative stride (jump)."""
>     rf, jump = 1, 1
>     for k, s in layers:
>         rf += (k - 1) * jump     # each layer widens the RF by (k-1) input-space steps
>         jump *= s
>     return rf, jump
>
> def out_size(n, k, s, p):
>     return (n + 2 * p - k) // s + 1
>
> print(receptive_field([(3, 1), (3, 1)]))          # (5, 1): two 3x3 = one 5x5
> print(receptive_field([(3, 1)] * 3))              # (7, 1): three 3x3 = one 7x7
> C = 256
> print("3x(3x3):", 3 * 9 * C * C, " 1x(7x7):", 49 * C * C)   # 27C^2 vs 49C^2
> print(out_size(224, 7, 2, 3), out_size(112, 3, 2, 1))     # 112 56 (ResNet stem)
> print("bottleneck:", 256 * 64 + 9 * 64 * 64 + 64 * 256, " basic:", 2 * 9 * 256 * 256)
> ```

> [!PITFALL]
> "ResNets work because they avoid vanishing gradients" is half the story. With BatchNorm, plain deep nets already had healthy gradient norms; the residual form mainly makes the identity easy to represent and smooths the loss landscape (Li et al., "Visualizing the Loss Landscape of Neural Nets", 2018), so optimisation is easier.

> [!PITFALL]
> Comparing a 2015 ResNet number with a 2022 model number compares recipes as much as architectures. "ResNet strikes back" (Wightman, Touvron, Jégou, 2021) trained the unchanged ResNet-50 to 80.4% top-1.

> [!DEEP] What experts know about CNN design
> **Residual networks behave like ensembles.** Veit, Wilber and Belongie ("Residual Networks Behave Like Ensembles of Relatively Shallow Networks", 2016) showed that deleting single blocks of a trained ResNet barely hurts it, unlike a VGG; most gradient flows through short paths. This is also why stochastic depth (Huang et al., 2016: randomly drop whole residual blocks in training) works as a regulariser.
>
> **Normalisation and initialisation.** Zero-initialising the last BN scale \( \gamma \) in each block (Goyal et al., 2017) makes every block start as the identity, which stabilises large-batch training. NFNets (Brock et al., 2021) reached strong accuracy without BatchNorm using scaled weight standardisation and adaptive gradient clipping, showing BN is a convenience, not a requirement.
>
> **Channel attention.** Squeeze-and-Excitation (Hu et al., 2018) pools each channel to one number, passes the vector through a tiny MLP and rescales channels by a sigmoid gate. It won ILSVRC 2017 and lives on in MBConv, EfficientNet and MobileNetV3.
>
> **Design spaces beat single designs.** RegNet (Radosavovic et al., "Designing Network Design Spaces", 2020) found that good networks have widths that increase roughly linearly across stages; quantised linear rules generate a whole family of strong models.
>
> **FLOPs are not latency.** EfficientNet has far fewer FLOPs than ResNet-50 at equal accuracy but is often not faster on GPUs: depthwise convolutions have low arithmetic intensity and many small kernels underuse the hardware. Always benchmark on the target device.
>
> **ConvNeXt V2** (Woo et al., 2023) added fully convolutional masked-autoencoder pretraining (FCMAE, sparse convs on visible patches) and Global Response Normalisation, showing that CNNs also benefit from MAE-style self-supervision.

> [!REMEMBER]
> - Output size \( \lfloor (n+2p-k)/s \rfloor + 1 \); conv params \( k^2 C_{in} C_{out} \).
> - \( y = x + F(x) \): identity shortcuts make depth easy to optimise; bottlenecks make it cheap.
> - EfficientNet scales depth, width and resolution together; ConvNeXt proved recipe + modern details close the CNN–ViT gap.

### Interview angle

"Why does ResNet work?" Say: the degradation problem (deeper plain nets train worse), identity is easy to represent, gradient has an identity path, smoother loss landscape, ensemble-of-paths view. Then mention the bottleneck block and zero-init of the last BN.

### Check yourself
- What was the degradation problem that motivated ResNet? :: Deeper plain networks had higher training error than shallower ones, an optimisation failure rather than overfitting.
- Why do two 3×3 convs beat one 5×5? :: Same 5×5 receptive field with 18C² instead of 25C² weights and one extra non-linearity.
- What role do 1×1 convs play in Inception and ResNet bottlenecks? :: They cheaply change the channel count (mix channels per pixel) so expensive 3×3 or 5×5 convs run on fewer channels.
- What is EfficientNet's compound scaling rule? :: Depth α^φ, width β^φ, resolution γ^φ with αβ²γ² ≈ 2, so each φ step about doubles FLOPs.
- Name four changes that turned ResNet-50 into ConvNeXt. :: Modern training recipe, patchify stem and 3:3:9:3 stages, depthwise 7×7 convs with inverted bottleneck, GELU + LayerNorm with fewer norms/activations.

### Flashcards
- Conv output size :: floor((n + 2p − k)/s) + 1.
- Residual block :: y = x + F(x); gradient ∂y/∂x = I + ∂F/∂x always contains the identity.
- AlexNet (2012) :: 8-layer CNN on 2 GPUs with ReLU and dropout; ImageNet top-5 error 15.3% vs 26.2%.
- VGG (2014) :: Deep stacks of 3×3 convs; simple, ~138M params (VGG-16), mostly in FC layers.
- Inception (2014) :: Parallel multi-scale branches with 1×1 channel reduction; 22 layers, ~7M params.
- ResNet-50 :: Bottleneck residual blocks, 25.6M params, ~4 GFLOPs, 76.1% with the original recipe, 80.4% with a modern one.
- EfficientNet :: NAS-found MBConv base, scaled by compound coefficient φ across depth/width/resolution.
- ConvNeXt (2022) :: ResNet modernised with Transformer-era choices; ConvNeXt-T 82.1%, matching Swin-T.

# Training recipes for image classification
<!-- mins: 14 | tags: augmentation, label-smoothing, mixup, cutmix, training -->

> [!TLDR]
> The same ResNet-50 scores 76% or 80% on ImageNet depending only on how it is trained. A modern recipe = strong data augmentation (random resized crop, RandAugment), label-mixing regularisers (mixup, CutMix), label smoothing, AdamW or LAMB with warmup and cosine decay, stochastic depth, and EMA weights. Each one encodes a prior: what should not change the label, and how confident the model is allowed to be.

## The problem

ImageNet has 1.28M training images. A ResNet-50 has 25.6M parameters and can memorise the training set. Without regularisation it becomes overconfident on training images and brittle on new ones. A good recipe gives it more effective data (augmentation) and softer, more honest targets (smoothing, mixing).

## The intuition

```diagram
{"type":"flow","title":"A modern classification training step","nodes":[
 {"id":"img","label":"Image batch","kind":"tensor","col":0,"row":0},
 {"id":"aug","label":"RandomResizedCrop + flip + RandAugment","col":1,"row":0},
 {"id":"mix","label":"mixup or CutMix","sub":"mix images and labels","col":2,"row":0,"hl":true},
 {"id":"net","label":"Model","sub":"stochastic depth","col":2,"row":1},
 {"id":"loss","label":"Cross-entropy","sub":"soft / smoothed targets","col":1,"row":1},
 {"id":"opt","label":"AdamW, warmup + cosine","sub":"EMA of weights","col":0,"row":1}],
 "edges":[{"from":"img","to":"aug"},{"from":"aug","to":"mix"},{"from":"mix","to":"net"},{"from":"net","to":"loss"},{"from":"loss","to":"opt"}],
 "caption":"Augmentation changes the inputs, mixing and smoothing change the targets, the optimiser schedule changes how fast we trust each step."}
```

> [!ANALOGY]
> Augmentation is showing a child the same dog from many angles and in many lights. Label smoothing is telling them "you are probably right, but never be 100% sure". Mixup is showing a double-exposed photo of a dog and a cat and saying "that is 70% dog, 30% cat".

## How it works

**Random resized crop** samples a crop covering 8%–100% of the image area with aspect ratio between 3/4 and 4/3, then resizes it to 224×224. It is the single most important augmentation: it teaches scale and position invariance.

**RandAugment** (Cubuk et al., 2020) applies \( N \) random operations (rotate, shear, colour, posterize, ...) each at magnitude \( M \). Two hyperparameters replace AutoAugment's expensive policy search (2019).

**Label smoothing** (Szegedy et al., "Rethinking the Inception Architecture", 2016) replaces the one-hot target \( y \) over \( K \) classes with

$$
y^{\text{LS}}_k = (1 - \varepsilon)\, y_k + \frac{\varepsilon}{K}
$$

where \( \varepsilon \) (typically 0.1) is the smoothing amount. The loss is still cross-entropy \( -\sum_k y^{\text{LS}}_k \log p_k \), but now the optimum is a finite logit gap instead of infinity.

**mixup** (Zhang et al., "mixup: Beyond Empirical Risk Minimization", 2018) blends two examples:

$$
\tilde{x} = \lambda x_i + (1-\lambda) x_j, \qquad \tilde{y} = \lambda y_i + (1-\lambda) y_j, \qquad \lambda \sim \operatorname{Beta}(\alpha, \alpha)
$$

\( x_i, x_j \) are two images, \( y_i, y_j \) their one-hot labels, and \( \alpha \) (0.2–0.8 on ImageNet) controls how often \( \lambda \) is near 0 or 1.

**CutMix** (Yun et al., 2019) pastes a rectangle from \( x_j \) into \( x_i \) instead of blending. The box has width \( W\sqrt{1-\lambda} \) and height \( H\sqrt{1-\lambda} \), so its area fraction is \( 1-\lambda \), and the label is mixed by the actual pasted area. Unlike mixup, every pixel stays a real pixel, which helps localisation.

**Optimisation**: linear warmup for a few epochs (large batches are unstable at first), then cosine decay \( \eta_t = \tfrac{1}{2}\eta_{\max}\left(1 + \cos(\pi t / T)\right) \), weight decay ~0.05 with AdamW, **stochastic depth** (drop residual blocks at random), and an **exponential moving average** (EMA) of weights used for evaluation.

```diagram
{"type":"plot","title":"Warmup (5 epochs) then cosine decay","x":[0,100],"y":[0,1.05],"xlabel":"epoch","ylabel":"lr / max lr","series":[
 {"label":"learning rate","fn":"x < 5 ? x / 5 : 0.5 * (1 + cos(PI * (x - 5) / 95))"}],
 "marks":[{"x":5,"label":"end of warmup"}]}
```

## Worked example

**Label smoothing**, \( K = 10 \), \( \varepsilon = 0.1 \): the true class target becomes \( 0.9 + 0.01 = 0.91 \) and each other class gets \( 0.01 \). The loss is minimised when the softmax matches this target, which needs a logit gap of \( \ln(0.91/0.01) = \ln 91 \approx 4.51 \). With one-hot targets, the optimal gap is infinite, so weights keep growing.

**mixup** with \( \lambda = 0.7 \), cat (class 0) mixed with dog (class 1): target \( [0.7, 0.3, 0] \). If the model predicts \( p = [0.6, 0.3, 0.1] \), the loss is \( -0.7\ln 0.6 - 0.3\ln 0.3 = 0.358 + 0.361 = 0.719 \).

**CutMix** with \( \lambda = 0.75 \) on 224×224: the box side is \( 224\sqrt{0.25} = 112 \), area \( 12{,}544 \) pixels = 25%, so the label is 75% image \( i \), 25% image \( j \).

> [!TRY]
> Implement label smoothing, mixup and CutMix in NumPy and check the numbers above.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def smooth(y_onehot, eps):
>     K = y_onehot.shape[-1]
>     return (1 - eps) * y_onehot + eps / K
>
> def soft_ce(logits, target):                      # logits, target: (B, K)
>     z = logits - logits.max(axis=1, keepdims=True)
>     logp = z - np.log(np.exp(z).sum(axis=1, keepdims=True))
>     return -(target * logp).sum(axis=1).mean()
>
> y = np.eye(10)[[3]]                               # one-hot for class 3, shape (1, 10)
> t = smooth(y, 0.1)
> print(t.round(3))                                 # 0.91 at index 3, 0.01 elsewhere
> best = np.log(t)                                  # logits whose softmax equals the target
> print("loss at optimum:", soft_ce(best, t).round(4), " gap:", (best[0, 3] - best[0, 0]).round(3))
>
> def mixup(x, y, alpha=0.2):                       # x: (B, C, H, W), y: (B, K)
>     lam = rng.beta(alpha, alpha)
>     perm = rng.permutation(len(x))
>     return lam * x + (1 - lam) * x[perm], lam * y + (1 - lam) * y[perm], lam
>
> def cutmix_box(H, W, lam):
>     r = np.sqrt(1 - lam)
>     h, w = int(H * r), int(W * r)
>     cy, cx = rng.integers(H), rng.integers(W)     # random centre; box is clipped at borders
>     y1, y2 = np.clip([cy - h // 2, cy + h // 2], 0, H)
>     x1, x2 = np.clip([cx - w // 2, cx + w // 2], 0, W)
>     lam_adj = 1 - (y2 - y1) * (x2 - x1) / (H * W) # recompute lambda from the real area
>     return (int(y1), int(y2), int(x1), int(x2)), round(float(lam_adj), 3)
>
> x = rng.normal(size=(4, 3, 8, 8)); yb = np.eye(5)[[0, 1, 2, 3]]
> xm, ym, lam = mixup(x, yb)
> print("lambda", round(lam, 3), "rows of mixed labels sum to", ym.sum(1))
> print(cutmix_box(224, 224, 0.75))
> print("mixup loss example:", round(-0.7 * np.log(0.6) - 0.3 * np.log(0.3), 3))  # 0.719
> ```

## In code (PyTorch / torchvision)

```python
import torch, torch.nn as nn
from torchvision.transforms import v2

train_tf = v2.Compose([
    v2.RandomResizedCrop(224, scale=(0.08, 1.0), antialias=True),
    v2.RandomHorizontalFlip(),
    v2.RandAugment(num_ops=2, magnitude=9),
    v2.ToImage(), v2.ToDtype(torch.float32, scale=True),
    v2.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
num_classes = 1000
mix = v2.RandomChoice([v2.MixUp(alpha=0.2, num_classes=num_classes),
                       v2.CutMix(alpha=1.0, num_classes=num_classes)])
criterion = nn.CrossEntropyLoss(label_smoothing=0.1)  # also accepts soft (B, K) targets

# inside the loop, after the DataLoader:
# images, labels = mix(images, labels)    # images (B,3,224,224), labels -> (B, K) soft targets
# loss = criterion(model(images), labels)
```

> [!PITFALL]
> Do not apply mixup/CutMix or heavy augmentation at evaluation time; use a deterministic resize + center crop. And remember that a model trained with label smoothing is a worse **teacher** for knowledge distillation: Müller, Kornblith and Hinton ("When Does Label Smoothing Help?", 2019) showed it erases the information in the non-target logits that distillation relies on.

> [!PITFALL]
> Train/test resolution discrepancy: random resized crops make objects look larger during training than in a center-cropped test image. Testing at a slightly higher resolution (or fine-tuning briefly at the test resolution) gives free accuracy (Touvron et al., "Fixing the train-test resolution discrepancy", FixRes 2019).

> [!DEEP] Why these tricks work, and how they interact
> **Label smoothing as calibration and geometry.** By capping the target probability, smoothing stops logits from growing without bound, which improves calibration (predicted confidence matches accuracy). Müller et al. visualised penultimate-layer features: with smoothing, each class forms a tight, equally spaced cluster, because the loss now penalises the distance to every wrong class template equally.
>
> **mixup as vicinal risk minimisation.** Standard training minimises loss on the training points only (empirical risk). mixup minimises loss on a "vicinity" of straight lines between points, which encourages the model to behave linearly between examples, reducing overconfident predictions far from data and improving robustness to label noise.
>
> **Augmentation strength should scale with model size and data.** Big models trained on ImageNet-1k need heavy augmentation; the same model trained on JFT-300M or LAION needs little. "How to train your ViT? Data, Augmentation, and Regularization in Vision Transformers" (Steiner et al., 2021) found that the right augmentation plus regularisation can be worth roughly a 10× increase in dataset size for ViTs.
>
> **Batch-size scaling.** Goyal et al. ("Accurate, Large Minibatch SGD: Training ImageNet in 1 Hour", 2017) introduced the linear scaling rule (multiply the learning rate by \( k \) when multiplying batch size by \( k \)) plus warmup. Beyond ~8k images per batch, layer-wise adaptive optimisers like LARS/LAMB help.
>
> **Repeated augmentation and EMA.** DeiT showed that including several augmented copies of the same image in a batch helps data-hungry transformers. An EMA of the weights \( \bar{\theta} \leftarrow 0.9999\,\bar{\theta} + 0.0001\,\theta \) averages out late-training noise and usually adds a few tenths of a point; the same idea becomes the "teacher" in MoCo, BYOL and DINO later in this track.
>
> **Which tricks matter most?** In "Bag of Tricks for Image Classification with Convolutional Neural Networks" (He et al., 2019), cosine decay, label smoothing, mixup and distillation each added roughly 0.3–1 point on ResNet-50; together with architecture tweaks (ResNet-D) they took it from 75.3% to about 79.3%.

> [!REMEMBER]
> - Label smoothing: target \( (1-\varepsilon)y + \varepsilon/K \); finite optimal logits, better calibration.
> - mixup blends images and labels with \( \lambda \sim \text{Beta}(\alpha,\alpha) \); CutMix pastes a box with area \( 1-\lambda \).
> - Recipe = augment + mix + smooth + warmup/cosine + AdamW + stochastic depth + EMA; compare models only under equal recipes.

### Check yourself
- With K = 5 and ε = 0.1, what is the smoothed target for the true class? :: 0.9 + 0.1/5 = 0.92; each wrong class gets 0.02.
- Why does label smoothing make optimal logits finite? :: The target is no longer 0/1, so softmax can match it exactly at a finite logit gap ln((1−ε+ε/K)/(ε/K)).
- How do mixup and CutMix differ? :: mixup blends whole images pixel-wise; CutMix pastes a rectangular patch and mixes labels by patch area, keeping pixels realistic.
- Why use learning-rate warmup? :: Early in training, with large batches and random weights, big steps are unstable (especially with Adam statistics and BN); ramping up avoids divergence.
- Why is label smoothing bad for a distillation teacher? :: It collapses the relative information among wrong-class logits that the student would learn from.

### Flashcards
- Label smoothing formula :: y_LS = (1 − ε)·y + ε/K; typical ε = 0.1.
- mixup :: x̃ = λx_i + (1−λ)x_j, ỹ = λy_i + (1−λ)y_j, λ ~ Beta(α, α).
- CutMix box size :: Width W√(1−λ), height H√(1−λ); label mixed by actual pasted area.
- RandomResizedCrop :: Crop 8–100% of area with aspect 3/4–4/3, resize to 224; the core ImageNet augmentation.
- RandAugment :: N random ops at a shared magnitude M; replaces AutoAugment's policy search.
- Cosine schedule :: η_t = ½η_max(1 + cos(πt/T)), usually after linear warmup.
- FixRes effect :: Train crops enlarge objects, so testing at higher resolution (or brief fine-tuning) improves accuracy.
- ResNet strikes back (2021) :: Modern recipe lifts an unchanged ResNet-50 to 80.4% top-1.

# Object detection basics: boxes, IoU, NMS and mAP
<!-- mins: 15 | tags: detection, iou, nms, map, evaluation -->

> [!TLDR]
> A detector outputs a **variable-size set** of (box, class, score) triples. Three tools sit under every detector: **IoU** measures how much two boxes overlap, **NMS** deletes duplicate boxes for the same object, and **mAP** scores the whole ranked list against ground truth. Learn them precisely; every detection paper and interview uses them.

## The problem

Classification answers "what is in the image?" with one label. Detection must answer "what is where?" for an unknown number of objects. That raises three questions with no counterpart in classification:

1. How do we compare a predicted box to a true box? (IoU)
2. Detectors propose thousands of candidate boxes, many on the same object. How do we keep one per object? (NMS)
3. How do we score a ranked list of boxes with confidences against a set of true boxes? (mAP)

## The intuition

A box is usually written as corners \( (x_1, y_1, x_2, y_2) \) or as centre and size \( (c_x, c_y, w, h) \). **IoU** (intersection over union, also called the Jaccard index) is "how much of the combined area is shared". 1 means identical boxes, 0 means no overlap.

**NMS** (non-maximum suppression) is a greedy clean-up: trust the most confident box, delete everything that overlaps it too much, repeat with the next most confident survivor.

> [!ANALOGY]
> NMS is a press conference where several reporters shout the same question. The moderator picks the loudest (highest score), and everyone asking basically the same question (IoU above threshold) sits down. Then the loudest remaining reporter gets a turn.

## How it works

**IoU** of boxes \( A \) and \( B \):

$$
\operatorname{IoU}(A, B) = \frac{|A \cap B|}{|A \cup B|} = \frac{|A \cap B|}{|A| + |B| - |A \cap B|}
$$

\( |A \cap B| \) is the overlap area, \( |A| \) and \( |B| \) are the box areas. For corner boxes, the intersection width is \( \max(0, \min(x_2^A, x_2^B) - \max(x_1^A, x_1^B)) \), and similarly for height.

**Greedy NMS** with threshold \( t \) (often 0.5–0.7):

1. Sort boxes by score, descending.
2. Take the top box, add it to the output.
3. Remove every remaining box with IoU > \( t \) against it.
4. Repeat from step 2 until no boxes remain.

NMS is run **per class** (a dog box should not suppress an overlapping person box).

```diagram
{"type":"plot","title":"Greedy NMS, IoU threshold 0.5","x":[0,11],"y":[0,8.5],"series":[
 {"label":"A 0.95","points":[[3,1],[7,1],[7,5],[3,5],[3,1]],"kind":"line"},
 {"label":"B 0.90","points":[[3.5,1.5],[7.5,1.5],[7.5,5.5],[3.5,5.5],[3.5,1.5]],"kind":"line"},
 {"label":"C 0.80","points":[[6,3],[9.5,3],[9.5,7],[6,7],[6,3]],"kind":"line"},
 {"label":"D 0.60","points":[[6.5,3.5],[9.5,3.5],[9.5,7.5],[6.5,7.5],[6.5,3.5]],"kind":"line"}],
 "marks":[{"at":[3,5],"label":"A"},{"at":[7.5,5.5],"label":"B"},{"at":[6,7],"label":"C"},{"at":[9.5,7.5],"label":"D"}],
 "steps":[
  {"note":"Four raw detections, sorted by score: A 0.95, B 0.90, C 0.80, D 0.60."},
  {"series":[
   {"label":"A 0.95 kept","points":[[3,1],[7,1],[7,5],[3,5],[3,1]],"kind":"line"},
   {"label":"B suppressed","points":[[3.5,1.5],[7.5,1.5],[7.5,5.5],[3.5,5.5],[3.5,1.5]],"kind":"line","style":"dashed"},
   {"label":"C 0.80","points":[[6,3],[9.5,3],[9.5,7],[6,7],[6,3]],"kind":"line"},
   {"label":"D 0.60","points":[[6.5,3.5],[9.5,3.5],[9.5,7.5],[6.5,7.5],[6.5,3.5]],"kind":"line"}],
   "note":"Keep A. IoU(A,B) = 0.62 > 0.5, so B is removed. IoU(A,C) = 0.07 and IoU(A,D) = 0.03, so they survive."},
  {"series":[
   {"label":"A 0.95 kept","points":[[3,1],[7,1],[7,5],[3,5],[3,1]],"kind":"line"},
   {"label":"B suppressed","points":[[3.5,1.5],[7.5,1.5],[7.5,5.5],[3.5,5.5],[3.5,1.5]],"kind":"line","style":"dashed"},
   {"label":"C 0.80 kept","points":[[6,3],[9.5,3],[9.5,7],[6,7],[6,3]],"kind":"line"},
   {"label":"D suppressed","points":[[6.5,3.5],[9.5,3.5],[9.5,7.5],[6.5,7.5],[6.5,3.5]],"kind":"line","style":"dashed"}],
   "note":"Next survivor is C: keep it. IoU(C,D) = 0.68 > 0.5, so D is removed."},
  {"series":[
   {"label":"A 0.95 kept","points":[[3,1],[7,1],[7,5],[3,5],[3,1]],"kind":"line"},
   {"label":"B removed","points":[],"kind":"line"},
   {"label":"C 0.80 kept","points":[[6,3],[9.5,3],[9.5,7],[6,7],[6,3]],"kind":"line"},
   {"label":"D removed","points":[],"kind":"line"}],
   "marks":[{"at":[3,5],"label":"A"},{"at":[6,7],"label":"C"}],
   "note":"Output {A, C}: one box per object. Note A and C overlap a little (IoU 0.07) and both survive."}]}
```

**mAP** (mean average precision). For one class:

1. Sort all detections across the test set by score.
2. Walk down the list. A detection is a **true positive** if it has IoU ≥ threshold with a not-yet-matched ground-truth box of that class, otherwise a **false positive** (duplicates are false positives).
3. After each detection, record precision \( P = \text{TP}/(\text{TP}+\text{FP}) \) and recall \( R = \text{TP}/N_{\text{gt}} \).
4. Make precision monotone, \( p_{\text{interp}}(r) = \max_{r' \ge r} p(r') \), and take the area under that curve:

$$
\text{AP} = \int_0^1 p_{\text{interp}}(r)\, dr
$$

**mAP** averages AP over classes. PASCAL VOC uses IoU 0.5 ("AP50"). **COCO AP** also averages over 10 IoU thresholds 0.50, 0.55, …, 0.95 (and uses 101 recall points), so it rewards precise localisation. COCO also reports AP for small (< 32² px), medium and large objects.

## Worked example

**IoU.** \( A = (1,1,5,5) \), \( B = (2,1,6,5) \). Intersection is \( 3 \times 4 = 12 \). Areas are 16 and 16, union \( 16 + 16 - 12 = 20 \). IoU = 0.6.

**AP.** One class, 3 ground-truth objects, 5 detections in score order: TP, FP, TP, FP, TP.

| Rank | Result | TP | FP | Precision | Recall |
|---|---|---|---|---|---|
| 1 | TP | 1 | 0 | 1.00 | 0.33 |
| 2 | FP | 1 | 1 | 0.50 | 0.33 |
| 3 | TP | 2 | 1 | 0.67 | 0.67 |
| 4 | FP | 2 | 2 | 0.50 | 0.67 |
| 5 | TP | 3 | 2 | 0.60 | 1.00 |

Interpolated precision is 1.0 up to recall 1/3, then 0.67 up to 2/3, then 0.6 up to 1. AP \( = \tfrac{1}{3}(1.0) + \tfrac{1}{3}(0.667) + \tfrac{1}{3}(0.6) \approx 0.756 \).

```diagram
{"type":"plot","title":"Precision–recall for the worked example","x":[0,1.05],"y":[0,1.1],"xlabel":"recall","ylabel":"precision","series":[
 {"label":"raw precision","points":[[0.333,1],[0.333,0.5],[0.667,0.667],[0.667,0.5],[1,0.6]],"kind":"scatter"},
 {"label":"interpolated (AP = area under)","points":[[0,1],[0.333,1],[0.333,0.667],[0.667,0.667],[0.667,0.6],[1,0.6]],"kind":"line"}],
 "caption":"Interpolation takes the best precision achievable at this recall or higher, giving a staircase whose area is AP."}
```

> [!TRY]
> IoU matrix, NMS and AP in NumPy. It reproduces the stepper (keeps A and C) and the table (AP ≈ 0.756).
>
> ```python
> import numpy as np
>
> def iou_matrix(a, b):                       # a: (N, 4), b: (M, 4) as x1, y1, x2, y2
>     tl = np.maximum(a[:, None, :2], b[None, :, :2])      # (N, M, 2) top-left of overlap
>     br = np.minimum(a[:, None, 2:], b[None, :, 2:])      # (N, M, 2) bottom-right
>     inter = np.clip(br - tl, 0, None).prod(-1)           # (N, M)
>     area = lambda x: (x[:, 2] - x[:, 0]) * (x[:, 3] - x[:, 1])
>     return inter / (area(a)[:, None] + area(b)[None, :] - inter)
>
> def nms(boxes, scores, thr=0.5):
>     order = np.argsort(-scores)
>     keep = []
>     while order.size:
>         i = order[0]; keep.append(int(i))
>         ious = iou_matrix(boxes[i:i + 1], boxes[order[1:]])[0]
>         order = order[1:][ious <= thr]               # drop boxes overlapping the kept one
>     return keep
>
> boxes = np.array([[3, 1, 7, 5], [3.5, 1.5, 7.5, 5.5], [6, 3, 9.5, 7], [6.5, 3.5, 9.5, 7.5]])
> scores = np.array([0.95, 0.90, 0.80, 0.60])
> print(iou_matrix(boxes, boxes).round(2))
> print("kept:", ["ABCD"[k] for k in nms(boxes, scores)])           # ['A', 'C']
>
> def average_precision(is_tp, n_gt):
>     tp = np.cumsum(is_tp); fp = np.cumsum(1 - np.asarray(is_tp))
>     rec = tp / n_gt; prec = tp / (tp + fp)
>     prec = np.maximum.accumulate(prec[::-1])[::-1]        # monotone envelope from the right
>     r = np.concatenate([[0], rec])
>     return float(np.sum((r[1:] - r[:-1]) * prec))         # area of the staircase
>
> print("AP =", round(average_precision([1, 0, 1, 0, 1], n_gt=3), 3))  # 0.756
> ```

## In code

```python
import torch
from torchvision.ops import nms, batched_nms, box_iou

boxes = torch.tensor([[3, 1, 7, 5], [3.5, 1.5, 7.5, 5.5], [6, 3, 9.5, 7], [6.5, 3.5, 9.5, 7.5]])  # (N, 4)
scores = torch.tensor([0.95, 0.90, 0.80, 0.60])                                                  # (N,)
labels = torch.tensor([0, 0, 1, 1])                                                              # class ids
print(nms(boxes, scores, iou_threshold=0.5))                  # tensor([0, 2])
print(batched_nms(boxes, scores, labels, iou_threshold=0.5))  # per-class NMS in one call
print(box_iou(boxes, boxes))                                  # (N, N) IoU matrix
```

> [!PITFALL]
> NMS has a hard failure mode: two genuinely different objects that overlap heavily (people in a crowd) get merged, because NMS only sees geometry and scores. Raising the threshold brings back duplicates. This is one motivation for NMS-free detectors (DETR, YOLOv10, YOLO26).

> [!PITFALL]
> "mAP" is ambiguous. VOC mAP@0.5 and COCO AP@[.5:.95] differ by 15–25 points for the same model. Always say which one, and on which split (COCO val2017 vs test-dev).

> [!DEEP] Details that separate practitioners from readers
> **Box regression losses.** L1/smooth-L1 on box coordinates does not match the IoU metric (the same L1 error matters more for a small box). IoU-based losses fix this: GIoU (Rezatofighi et al., 2019) adds a penalty \( -|C \setminus (A \cup B)|/|C| \) using the smallest enclosing box \( C \), so non-overlapping boxes still get a gradient; DIoU/CIoU (2020) add centre distance and aspect-ratio terms.
>
> **Soft-NMS** (Bodla et al., 2017) decays the scores of overlapping boxes instead of deleting them, e.g. \( s_i \leftarrow s_i \, e^{-\mathrm{IoU}^2/\sigma} \), which helps crowded scenes at almost no cost.
>
> **The batched-NMS trick.** To do per-class NMS in one call, implementations add a large class-dependent offset to every box (class \( c \) boxes shifted by \( c \times (\max \text{coord} + 1) \)), so boxes of different classes can never overlap. torchvision's `batched_nms` does this.
>
> **COCO evaluation details.** pycocotools keeps at most 100 detections per image (so more low-score boxes cannot inflate recall indefinitely), uses 101-point interpolation, ignores "crowd" regions, and reports AR (average recall) too. Because AP integrates over recall, adding many low-confidence detections almost never hurts AP; this is why detectors output hundreds of boxes with a score threshold near 0.001 in benchmarks, but you need a real threshold in production.
>
> **Score calibration matters in deployment.** mAP is ranking-based, so a detector can have great mAP and badly calibrated scores. If downstream logic uses a fixed confidence threshold, check calibration or tune per class.

> [!REMEMBER]
> - IoU = intersection / (area A + area B − intersection).
> - Greedy NMS: keep the best, delete overlaps above the threshold, repeat; run per class.
> - AP = area under the interpolated precision–recall curve; COCO averages it over IoU 0.50:0.95.

### Check yourself
- Compute IoU of (0,0,4,4) and (2,2,6,6). :: Intersection 2×2 = 4, union 16 + 16 − 4 = 28, IoU = 4/28 ≈ 0.14.
- Why is NMS run per class? :: Overlapping objects of different classes (person on a horse) are both correct and must not suppress each other.
- In AP computation, what happens to a second detection matching an already-matched ground truth? :: It counts as a false positive.
- Why is COCO AP lower than VOC AP50 for the same detector? :: COCO averages over IoU thresholds up to 0.95, demanding much tighter boxes.
- What failure mode of NMS motivates NMS-free detectors? :: Heavily overlapping distinct objects (crowds) get suppressed, and the hand-tuned threshold trades misses for duplicates.

### Flashcards
- IoU :: |A ∩ B| / |A ∪ B|; 1 = identical boxes, 0 = disjoint.
- Greedy NMS :: Sort by score; keep top box; remove boxes with IoU > threshold; repeat.
- Precision and recall in detection :: P = TP/(TP+FP) over predictions; R = TP/number of ground-truth boxes.
- AP :: Area under the monotone (interpolated) precision–recall curve for one class.
- COCO AP :: Mean AP over IoU thresholds 0.50:0.05:0.95 and over 80 classes, 101 recall points, max 100 detections per image.
- Soft-NMS :: Decays overlapping boxes' scores instead of deleting them; helps crowded scenes.
- GIoU :: IoU − |C \ (A∪B)|/|C| with C the smallest enclosing box; gives gradients even with no overlap.

# Two-stage detectors: the R-CNN family
<!-- mins: 16 | tags: detection, r-cnn, faster-rcnn, rpn, anchors, roi-align -->

> [!TLDR]
> Two-stage detectors first propose "something might be here" regions, then classify and refine each one. The family evolved from R-CNN (2014: run a CNN on 2000 crops) to Fast R-CNN (2015: run the CNN once, pool features per region) to Faster R-CNN (2015: a Region Proposal Network with **anchors** proposes regions from the same features). Add FPN for multi-scale features and RoIAlign for exact pooling and you have the backbone of Mask R-CNN.

## The problem

A sliding-window classifier over every position, scale and aspect ratio is millions of CNN evaluations per image. We need to look only where objects probably are, and we need to share computation between overlapping windows.

## The intuition

Split the job in two. Stage 1 is a cheap, class-agnostic "objectness" detector that proposes a few hundred regions. Stage 2 is an accurate classifier that looks closely at each proposal and nudges its box. Each version of R-CNN moved more of the pipeline onto shared GPU features.

```diagram
{"type":"flow","title":"From R-CNN to Faster R-CNN","nodes":[
 {"id":"img","label":"Image","kind":"tensor","col":0,"row":0},
 {"id":"bb","label":"Backbone CNN","sub":"run once","col":1,"row":0},
 {"id":"rpn","label":"Region Proposal Network","sub":"anchors → ~300 boxes","col":2,"row":0,"hl":true},
 {"id":"roi","label":"RoI pooling / RoIAlign","sub":"7×7 features per box","col":1,"row":1},
 {"id":"head","label":"Head","sub":"class + box refine","col":2,"row":1}],
 "edges":[{"from":"img","to":"bb"},{"from":"bb","to":"rpn","label":"shared features"},{"from":"rpn","to":"roi","label":"proposals"},{"from":"bb","to":"roi"},{"from":"roi","to":"head"}],
 "steps":[
  {"nodes":[
   {"id":"img","label":"Image","kind":"tensor","col":0,"row":0},
   {"id":"ss","label":"Selective search","sub":"~2000 regions, CPU","col":1,"row":0,"hl":true},
   {"id":"warp","label":"Crop + warp each","sub":"227×227","col":2,"row":0},
   {"id":"cnn","label":"CNN per region","sub":"2000 forward passes","col":2,"row":1,"hl":true},
   {"id":"svm","label":"SVM + box regressor","col":1,"row":1}],
   "edges":[{"from":"img","to":"ss"},{"from":"ss","to":"warp"},{"from":"warp","to":"cnn"},{"from":"cnn","to":"svm"}],
   "note":"R-CNN (2014): about 2000 separate CNN passes per image, tens of seconds per image, multi-stage training."},
  {"nodes":[
   {"id":"img","label":"Image","kind":"tensor","col":0,"row":0},
   {"id":"bb","label":"Backbone CNN","sub":"run once","col":1,"row":0,"hl":true},
   {"id":"ss","label":"Selective search","sub":"still on CPU","col":2,"row":0},
   {"id":"roi","label":"RoI pooling","sub":"7×7 per region","col":1,"row":1,"hl":true},
   {"id":"head","label":"Softmax + box head","sub":"one multi-task loss","col":2,"row":1}],
   "edges":[{"from":"img","to":"bb"},{"from":"img","to":"ss","bend":-40},{"from":"bb","to":"roi"},{"from":"ss","to":"roi","label":"proposals"},{"from":"roi","to":"head"}],
   "note":"Fast R-CNN (2015): one CNN pass, regions pooled from the feature map. Proposals are now the bottleneck."},
  {"note":"Faster R-CNN (2015): the RPN predicts proposals from the same features, so the whole detector runs on the GPU (~5 fps with VGG-16)."}]}
```

> [!ANALOGY]
> Stage 1 is airport security's walk-through scanner: fast, sensitive, flags anyone vaguely suspicious. Stage 2 is the officer who takes each flagged person aside and looks carefully. The scanner can afford false alarms because the officer filters them.

## How it works

**Anchors.** At every position of a stride-16 feature map, the RPN places \( k = 9 \) reference boxes: 3 scales (128², 256², 512² pixels) × 3 aspect ratios (1:2, 1:1, 2:1). For a ~1000×600 image the feature map is about 60×40, so there are \( 60 \times 40 \times 9 = 21{,}600 \) anchors.

For each anchor the RPN predicts an objectness score and 4 offsets. Offsets are relative to the anchor \( (x_a, y_a, w_a, h_a) \):

$$
t_x = \frac{x - x_a}{w_a},\quad t_y = \frac{y - y_a}{h_a},\quad t_w = \log\frac{w}{w_a},\quad t_h = \log\frac{h}{h_a}
$$

\( (x, y, w, h) \) is the box centre and size. Dividing by anchor size makes offsets scale-invariant; the log makes width and height changes multiplicative and always positive after decoding.

**Labels for anchors.** Positive if IoU > 0.7 with some ground truth (or it is the best anchor for that ground truth), negative if IoU < 0.3 with all, ignored otherwise. Each step samples 256 anchors, up to half positive, to fight the huge imbalance.

**Loss** (same form for the RPN and the second-stage head):

$$
L = \frac{1}{N_{\text{cls}}}\sum_i L_{\text{cls}}(p_i, p_i^*) + \lambda \frac{1}{N_{\text{reg}}}\sum_i p_i^*\, \operatorname{smooth}_{L_1}(t_i - t_i^*)
$$

\( p_i \) is the predicted probability for anchor \( i \), \( p_i^* \in \{0, 1\} \) its label, \( t_i \) and \( t_i^* \) predicted and target offsets, and \( \lambda \) balances the two terms. Only positives (\( p_i^* = 1 \)) pay box loss. \( \operatorname{smooth}_{L_1}(u) = 0.5u^2 \) if \( |u| < 1 \), else \( |u| - 0.5 \): quadratic near zero, linear for outliers.

**RoI pooling vs RoIAlign.** Each proposal must become a fixed 7×7 feature grid. RoI pooling (Fast R-CNN) rounds the proposal to the feature-map grid, then rounds again when splitting into bins. At stride 16, a rounding of half a cell is 8 pixels in the image. **RoIAlign** (Mask R-CNN, He et al., 2017) never rounds: it samples features at exact fractional locations by bilinear interpolation and averages a few sample points per bin. It improved mask AP substantially and is now the default.

**FPN** (Lin et al., "Feature Pyramid Networks for Object Detection", 2017) adds a top-down path with lateral connections so every scale (strides 4 to 64) has semantically strong features. Small RoIs pool from fine levels and large RoIs from coarse levels: level \( k = \lfloor 4 + \log_2(\sqrt{wh}/224) \rfloor \).

## Worked example

Anchor centre (100, 100), size 128×128. Ground truth centre (110, 96), size 160×120.

- \( t_x = 10/128 = 0.078 \), \( t_y = -4/128 = -0.031 \)
- \( t_w = \ln(160/128) = \ln 1.25 = 0.223 \), \( t_h = \ln(120/128) = \ln 0.9375 = -0.065 \)

These small, well-scaled numbers are what the regressor learns. Decoding inverts it: \( w = w_a e^{t_w} = 128 \times 1.25 = 160 \).

RoI quantisation: a proposal starting at \( x = 37 \) px maps to \( 37/16 = 2.31 \) feature cells. RoI pooling rounds to cell 2, a shift of \( 0.31 \times 16 = 5 \) px. RoIAlign samples at 2.31 exactly.

> [!TRY]
> Generate anchors, encode a ground-truth box and decode it back (NumPy).
>
> ```python
> import numpy as np
>
> def make_anchors(feat_h, feat_w, stride=16, scales=(128, 256, 512), ratios=(0.5, 1.0, 2.0)):
>     base = []
>     for s in scales:
>         for r in ratios:                      # r = h / w, area stays s*s
>             w = s / np.sqrt(r); h = s * np.sqrt(r)
>             base.append([w, h])
>     base = np.array(base)                     # (9, 2)
>     ys, xs = np.mgrid[0:feat_h, 0:feat_w]
>     ctr = (np.stack([xs, ys], -1).reshape(-1, 2) + 0.5) * stride   # (H*W, 2) pixel centres
>     ctr = np.repeat(ctr, len(base), axis=0)                         # (H*W*9, 2)
>     wh = np.tile(base, (feat_h * feat_w, 1))                        # (H*W*9, 2)
>     return np.concatenate([ctr, wh], 1)                             # (H*W*9, 4) as cx, cy, w, h
>
> def encode(gt, a):                            # both (cx, cy, w, h)
>     return np.array([(gt[0] - a[0]) / a[2], (gt[1] - a[1]) / a[3],
>                      np.log(gt[2] / a[2]), np.log(gt[3] / a[3])])
>
> def decode(t, a):
>     return np.array([a[0] + t[0] * a[2], a[1] + t[1] * a[3], a[2] * np.exp(t[2]), a[3] * np.exp(t[3])])
>
> A = make_anchors(40, 60)
> print("anchors:", A.shape)                    # (21600, 4)
> anchor = np.array([100, 100, 128, 128.]); gt = np.array([110, 96, 160, 120.])
> t = encode(gt, anchor)
> print("targets:", t.round(3))                 # [ 0.078 -0.031  0.223 -0.065]
> print("decoded:", decode(t, anchor))          # back to [110, 96, 160, 120]
>
> def smooth_l1(u):
>     u = np.abs(u); return np.where(u < 1, 0.5 * u ** 2, u - 0.5)
> print(smooth_l1(np.array([0.1, 0.9, 3.0])))   # [0.005 0.405 2.5]
> ```

## In code

```python
import torch
from torchvision.models.detection import fasterrcnn_resnet50_fpn_v2, FasterRCNN_ResNet50_FPN_V2_Weights
from torchvision.ops import roi_align

weights = FasterRCNN_ResNet50_FPN_V2_Weights.DEFAULT
model = fasterrcnn_resnet50_fpn_v2(weights=weights).eval()
img = torch.rand(3, 480, 640)                         # (C, H, W) float in [0, 1]
with torch.no_grad():
    out = model([img])[0]                             # list of images in, list of dicts out
print(out["boxes"].shape, out["labels"][:5], out["scores"][:5])   # (N, 4) x1,y1,x2,y2
names = weights.meta["categories"]                    # COCO class names

feat = torch.randn(1, 256, 50, 50)                    # (B, C, H/16, W/16) feature map
rois = torch.tensor([[0, 37.0, 40.0, 197.0, 160.0]])  # (K, 5): batch index, x1, y1, x2, y2 in pixels
pooled = roi_align(feat, rois, output_size=(7, 7), spatial_scale=1 / 16, sampling_ratio=2, aligned=True)
print(pooled.shape)                                   # (1, 256, 7, 7)
```

> [!PITFALL]
> Anchor hyperparameters silently cap what you can detect. If your objects are tiny (satellite cars) or extremely elongated (text lines), the default 128–512 px anchors with ratios 0.5–2 may never reach IoU 0.7 with them, so they never become positives. Check anchor–ground-truth IoU statistics on your data first.

> [!DEEP] Why two-stage detectors were more accurate, and what replaced that edge
> **Imbalance handled by design.** The RPN plus sampling reduces ~20k anchors to ~2k proposals and then to 512 sampled RoIs at a 1:3 positive:negative ratio, so the second-stage classifier never drowns in easy background. One-stage detectors had to solve this with a loss (focal loss, next lesson).
>
> **Re-aligned features.** Stage 2 pools features at the proposal's exact location, so the classifier sees a centred, scale-normalised object. One-stage heads classify from a fixed grid location.
>
> **Cascade R-CNN** (Cai and Vasconcelos, 2018) noticed that a head trained at IoU 0.5 produces boxes good to about IoU 0.5; training a sequence of heads at IoU 0.5, 0.6, 0.7, each refining the previous one's boxes, gives several points of high-IoU AP.
>
> **Mask R-CNN** (He, Gkioxari, Dollár, Girshick, 2017) added a small FCN branch predicting a 28×28 binary mask per RoI, per class with a sigmoid, decoupling mask prediction from classification. RoIAlign was essential for this pixel-level task.
>
> **Today.** Two-stage detectors remain strong baselines in libraries (Detectron2, MMDetection, torchvision) and in instance segmentation, but the speed–accuracy frontier moved to one-stage CNNs (YOLO family) and DETR-style transformers. Anchors themselves are mostly gone: anchor-free heads (FCOS, CenterNet, YOLOX onward) predict boxes directly from points.

> [!REMEMBER]
> - R-CNN → Fast R-CNN (share the CNN, RoI pool) → Faster R-CNN (RPN with anchors).
> - Box targets: \( t_x = \Delta x/w_a \), \( t_w = \log(w/w_a) \); positives IoU > 0.7, negatives < 0.3.
> - RoIAlign samples at exact positions with bilinear interpolation; FPN gives every scale strong features.

### Check yourself
- What did Fast R-CNN change compared with R-CNN? :: It runs the CNN once per image and pools each region's features from the shared map (RoI pooling), with one multi-task loss.
- What did Faster R-CNN change compared with Fast R-CNN? :: Proposals come from a Region Proposal Network on the shared features instead of CPU selective search.
- Why are box widths encoded as log(w/w_a)? :: It makes the target scale-invariant and symmetric for growing/shrinking, and decoding w_a·e^t is always positive.
- What problem does RoIAlign fix? :: Quantisation in RoI pooling (rounding box edges and bins to the grid) misaligns features by up to a stride; RoIAlign uses bilinear sampling at exact positions.
- How does FPN decide which level a RoI pools from? :: Larger boxes use coarser levels: k = floor(4 + log2(√(wh)/224)).

### Flashcards
- Anchor :: A fixed reference box at each feature-map location; the network predicts offsets and objectness relative to it.
- Faster R-CNN anchors :: 3 scales (128, 256, 512) × 3 ratios (1:2, 1:1, 2:1) = 9 per location at stride 16.
- RPN labelling :: IoU > 0.7 positive, < 0.3 negative, 256 sampled anchors per image up to 1:1.
- Smooth L1 :: 0.5u² if |u| < 1 else |u| − 0.5; robust box regression loss.
- RoIAlign :: Bilinear-sampled RoI features with no rounding; introduced by Mask R-CNN (2017).
- FPN :: Top-down pathway + lateral connections giving semantically strong features at every stride.
- Cascade R-CNN :: Sequential heads trained at increasing IoU thresholds (0.5, 0.6, 0.7) for precise boxes.

# One-stage detectors: YOLO, SSD and RetinaNet's focal loss
<!-- mins: 16 | tags: detection, yolo, ssd, retinanet, focal-loss -->

> [!TLDR]
> One-stage detectors predict classes and boxes directly from a dense grid of locations in one pass: fast and simple, but they face ~100,000 candidate locations per image, nearly all background. YOLO (2016) and SSD (2016) made real-time detection practical; RetinaNet's **focal loss** (2017) fixed the class imbalance by down-weighting easy examples, letting one-stage detectors match two-stage accuracy. Modern YOLOs add anchor-free heads, smarter label assignment and, most recently, NMS-free outputs.

## The problem

A one-stage detector scores every anchor or grid location. With ~100k locations and maybe 5 objects, almost all training examples are easy background. Even if each easy negative contributes a tiny loss, 100k tiny losses swamp the few informative ones, and the gradient mostly teaches "background is background".

## The intuition

Turn detection into dense prediction: put a small head on each feature-map cell that says "which class, if any, is centred here, and where is its box?". Then fix the training signal so that examples the model already gets right stop dominating.

```diagram
{"type":"compare","title":"Two-stage vs one-stage","cols":[
 {"title":"Two-stage (Faster R-CNN)","points":["Proposals, then per-RoI classification","Sampling fixes imbalance","Re-pooled, aligned features","Slower, higher accuracy historically"],"verdict":"Accuracy first"},
 {"title":"One-stage (YOLO, SSD, RetinaNet)","points":["Dense predictions in one pass","Needs focal loss / good assignment","Simple to deploy, real-time","Now matches or beats two-stage"],"verdict":"Speed first","hl":true}]}
```

## How it works

**YOLO v1** (Redmon et al., "You Only Look Once: Unified, Real-Time Object Detection", 2016) divides the image into an \( S \times S \) grid. Each cell predicts \( B \) boxes (each with \( x, y, w, h \) and a confidence) and one set of \( C \) class probabilities. With \( S = 7, B = 2, C = 20 \), the output is a \( 7 \times 7 \times (2 \cdot 5 + 20) = 7 \times 7 \times 30 \) tensor. It ran at 45 fps but struggled with small, clustered objects (one class per cell).

**SSD** (Liu et al., "SSD: Single Shot MultiBox Detector", 2016) predicts from several feature maps of decreasing resolution, with default boxes (anchors) at each, so small objects come from fine maps and large ones from coarse maps. SSD300 has 8,732 default boxes and uses hard negative mining at 3:1 negatives:positives.

**RetinaNet** (Lin, Goyal, Girshick, He, Dollár, "Focal Loss for Dense Object Detection", 2017) = ResNet + FPN + two small conv subnets (class, box) + the **focal loss**. With \( p_t \) the model's probability for the true class (so \( p_t = p \) for positives, \( 1-p \) for negatives):

$$
\text{CE}(p_t) = -\log p_t, \qquad \text{FL}(p_t) = -\alpha_t (1 - p_t)^{\gamma} \log p_t
$$

\( \gamma \ge 0 \) is the focusing parameter: the factor \( (1-p_t)^\gamma \) is near 0 for well-classified examples (\( p_t \to 1 \)) and near 1 for hard ones. \( \alpha_t \) is a class-balancing weight (\( \alpha = 0.25 \) for positives, \( 0.75 \) for negatives). The paper's defaults: \( \gamma = 2, \alpha = 0.25 \).

```diagram
{"type":"plot","title":"Focal loss down-weights easy examples","x":[0.01,1],"y":[0,4],"xlabel":"p_t (probability of the true class)","ylabel":"loss","series":[
 {"label":"CE (γ = 0)","fn":"-log(x)"},
 {"label":"γ = 0.5","fn":"-pow(1 - x, 0.5) * log(x)"},
 {"label":"γ = 2","fn":"-pow(1 - x, 2) * log(x)"},
 {"label":"γ = 5","fn":"-pow(1 - x, 5) * log(x)","style":"dashed"}],
 "marks":[{"x":0.9,"label":"easy: p_t = 0.9"}],
 "caption":"At p_t = 0.9 the γ = 2 loss is 100× smaller than cross-entropy; hard examples (small p_t) keep nearly full loss."}
```

**Modern YOLO-style detectors** (YOLOX 2021, YOLOv8 2023, YOLO11 2024 and successors) share four ideas:

1. **Anchor-free heads**: each location directly predicts distances to the box sides, as in FCOS (Tian et al., 2019).
2. **Decoupled heads**: separate branches for classification and regression.
3. **Dynamic label assignment** (SimOTA, Task-Aligned Assigner): which predictions count as positives is decided by a cost that mixes classification score and IoU, not by fixed anchor IoU rules.
4. **Box quality modelling**: IoU-aware scores, Distribution Focal Loss (from Generalized Focal Loss, Li et al., 2020).

Then the NMS-free turn: **YOLOv10** (Wang et al., 2024) trains a one-to-many head for rich supervision plus a one-to-one head used at inference, so no NMS is needed. **Ultralytics YOLO26** (released 2025, paper 2026) keeps a dual-head NMS-free design, removes DFL for a lighter head, and trains with MuSGD, a hybrid of the Muon optimiser and SGD.

## Worked example: the imbalance in numbers

Take 100,000 easy negatives each at \( p_t = 0.99 \) and 10 hard positives at \( p_t = 0.3 \).

- **Cross-entropy**: easy total \( 100{,}000 \times 0.01005 = 1005 \); hard total \( 10 \times 1.204 = 12.0 \). Easy examples are **98.8%** of the loss.
- **Focal loss, \( \gamma = 2 \)** (ignoring \( \alpha \)): easy factor \( 0.01^2 = 10^{-4} \), total \( 0.10 \); hard factor \( 0.7^2 = 0.49 \), total \( 5.9 \). Hard examples are now **98.3%** of the loss.

A single example at \( p_t = 0.9 \): CE \( = 0.105 \), FL \( = 0.01 \times 0.105 = 0.00105 \), 100× smaller. At \( p_t = 0.968 \), \( (1 - 0.968)^2 \approx 0.001 \), about 1000× smaller.

> [!TRY]
> Reproduce the imbalance numbers and see how γ shifts where the loss comes from (NumPy).
>
> ```python
> import numpy as np
>
> def focal(p_t, gamma, alpha_t=1.0):
>     return -alpha_t * (1 - p_t) ** gamma * np.log(p_t)
>
> n_easy, p_easy = 100_000, 0.99
> n_hard, p_hard = 10, 0.30
> for g in [0, 0.5, 1, 2, 5]:
>     easy = n_easy * focal(p_easy, g); hard = n_hard * focal(p_hard, g)
>     print(f"gamma={g}: easy={easy:9.4f} hard={hard:7.3f} hard share={hard / (easy + hard):.1%}")
>
> # Prior-probability bias init: start every anchor at p = 0.01 'object'
> pi = 0.01
> b = -np.log((1 - pi) / pi)
> print("bias init:", round(b, 3), " sigmoid(b) =", round(1 / (1 + np.exp(-b)), 4))   # -4.595, 0.01
> ```

## In code

```python
import torch
from torchvision.ops import sigmoid_focal_loss

logits = torch.randn(8, 80)                       # (num_anchors, num_classes) raw scores
targets = torch.zeros(8, 80); targets[0, 3] = 1   # one positive; per-class sigmoid, not softmax
loss = sigmoid_focal_loss(logits, targets, alpha=0.25, gamma=2.0, reduction="sum")
loss = loss / max(1, int(targets.sum()))          # RetinaNet normalises by number of positives
print(loss)

# Ultralytics API (pip install ultralytics); model names change by release:
# from ultralytics import YOLO
# model = YOLO("yolo11n.pt"); results = model("bus.jpg"); print(results[0].boxes.xyxy)
```

> [!PITFALL]
> Without the prior bias initialisation, a focal-loss detector diverges in the first iterations: all ~100k anchors start at \( p = 0.5 \), so negatives produce a huge loss. RetinaNet sets the final classification bias to \( b = -\log((1-\pi)/\pi) \approx -4.6 \) for \( \pi = 0.01 \).

> [!PITFALL]
> Version numbers are not a quality ranking. "YOLOv5", "YOLOv8", "YOLO11" and "YOLO26" come from Ultralytics; "YOLOv7", "YOLOv9", "YOLOv10", "YOLOv12" from different academic groups. Compare on the same benchmark (COCO val AP vs latency on the same hardware and precision).

> [!DEEP] Label assignment is the real battleground
> **ATSS** (Zhang et al., "Bridging the Gap Between Anchor-based and Anchor-free Detection via Adaptive Training Sample Selection", 2020) showed that the accuracy gap between anchor-based RetinaNet and anchor-free FCOS came almost entirely from **how positives and negatives are chosen**, not from anchors vs points. ATSS picks, for each ground truth, the top-k closest anchors per level and sets the IoU threshold adaptively at mean + std of their IoUs.
>
> **Dynamic assignment.** OTA (2021) framed assignment as optimal transport; SimOTA (YOLOX) approximates it cheaply; TAL (TOOD, 2021) uses \( s^\alpha \cdot u^\beta \) with classification score \( s \) and IoU \( u \), aligning the two tasks so the highest-scoring box is also the best-localised one. This alignment is what makes NMS-free inference possible later: if exactly one prediction per object is trained as positive, there are no duplicates to suppress.
>
> **Quality-aware classification.** Generalized Focal Loss (Li et al., 2020) merges the class score with predicted IoU into one "quality" target (Quality Focal Loss) and models each box side as a discrete distribution (Distribution Focal Loss) so ambiguous edges get spread-out predictions.
>
> **Why focal loss is rarely needed in two-stage detectors.** Proposal filtering and fixed-ratio sampling already remove easy negatives. Focal loss is a soft version of hard negative mining that uses every example with an automatic weight.
>
> **Real-time transformers.** RT-DETR (Baidu, 2023, "DETRs Beat YOLOs on Real-time Object Detection") and later D-FINE and RF-DETR (Roboflow, 2025, DINOv2 backbone) brought DETR-style NMS-free detectors to real-time speeds, so the choice in 2026 is less "YOLO vs DETR" and more "which assignment and backbone for my latency budget".

> [!REMEMBER]
> - One-stage = dense predictions per location; fast, but extreme foreground/background imbalance.
> - Focal loss \( -\alpha_t(1-p_t)^\gamma \log p_t \) with \( \gamma = 2 \) shrinks easy-example loss by 100–1000×.
> - Modern YOLOs: anchor-free, decoupled heads, dynamic label assignment; latest ones are NMS-free.

### Check yourself
- What is the shape of YOLOv1's output for S = 7, B = 2, C = 20? :: 7 × 7 × 30, since each cell predicts 2 boxes × 5 numbers + 20 class probabilities.
- Why does cross-entropy fail for dense detectors? :: Tens of thousands of easy negatives each add a small loss that together dominates the gradient over the few hard, informative examples.
- With γ = 2, how much is the loss of an example at p_t = 0.9 reduced? :: By (1 − 0.9)² = 0.01, i.e. 100×.
- Why initialise RetinaNet's class bias to about −4.6? :: So every anchor starts with p ≈ 0.01, preventing a huge initial loss from the many negatives that would destabilise training.
- How does YOLOv10 avoid NMS? :: It trains a one-to-one matched head (plus a one-to-many head for extra supervision) so each object gets a single prediction at inference.

### Flashcards
- Focal loss :: FL(p_t) = −α_t (1 − p_t)^γ log p_t; defaults γ = 2, α = 0.25.
- YOLOv1 (2016) :: 7×7 grid, 2 boxes per cell, one class distribution per cell; 45 fps.
- SSD (2016) :: Multi-scale feature maps with default boxes; SSD300 has 8,732 boxes; hard negative mining 3:1.
- RetinaNet (2017) :: ResNet + FPN + class/box subnets + focal loss; first one-stage detector to match two-stage accuracy.
- Anchor-free detection :: Predict box-side distances from points (FCOS) or object centres as heatmap peaks (CenterNet).
- ATSS finding :: The anchor-based vs anchor-free gap came from positive/negative sample selection, not anchors themselves.
- YOLO26 :: Ultralytics detector with NMS-free dual-head design, no DFL, trained with the MuSGD optimiser.
- Prior bias init :: b = −log((1−π)/π); π = 0.01 gives b ≈ −4.6.

# DETR and detection as set prediction
<!-- mins: 14 | tags: detection, detr, transformers, hungarian-matching -->

> [!TLDR]
> DETR (Carion et al., 2020) treats detection as predicting a **set**: a transformer decoder turns a fixed number of learned "object queries" into box–class pairs, and training uses **Hungarian matching** to pair each ground-truth object with exactly one prediction. No anchors, no NMS, no hand-designed assignment rules. It was slow to train and weak on small objects; Deformable DETR, denoising training and DINO fixed that, and DETR-style detectors now lead COCO and are real-time.

## The problem

Classic detectors are full of hand-designed parts: anchor sizes, IoU thresholds for positives, NMS thresholds. Each is a hyperparameter that encodes a guess about the data. They exist because the model predicts many overlapping candidates and we must decide afterwards which ones count.

If the model could output exactly one prediction per object, all of that machinery would disappear. That is a set prediction problem: the output is an unordered set, so the loss must not depend on the order of predictions.

## The intuition

Give the decoder \( N = 100 \) learned query slots. Each slot asks "is there an object for me, and where?". Self-attention between queries lets them coordinate ("you take the dog, I take the cat"). For the loss, find the best one-to-one pairing between slots and ground-truth objects; unpaired slots must predict "no object" (\( \varnothing \)).

```diagram
{"type":"flow","title":"DETR architecture","nodes":[
 {"id":"img","label":"Image","kind":"tensor","col":0,"row":0},
 {"id":"cnn","label":"CNN backbone","sub":"ResNet-50, stride 32","col":1,"row":0},
 {"id":"enc","label":"Transformer encoder","sub":"tokens + 2-D pos. enc.","col":2,"row":0},
 {"id":"q","label":"100 object queries","sub":"learned embeddings","kind":"tensor","col":0,"row":1},
 {"id":"dec","label":"Transformer decoder","sub":"self- + cross-attention","col":1,"row":1,"hl":true},
 {"id":"ffn","label":"FFN per query","sub":"class (+ ∅) and box","col":2,"row":1}],
 "edges":[{"from":"img","to":"cnn"},{"from":"cnn","to":"enc"},{"from":"enc","to":"dec","label":"memory"},{"from":"q","to":"dec"},{"from":"dec","to":"ffn"}],
 "caption":"The decoder's queries cross-attend to image features and self-attend to each other, which is what lets them avoid duplicates."}
```

> [!ANALOGY]
> Object queries are 100 detectives sent into a crime scene photo. They talk to each other (self-attention) so two detectives do not chase the same suspect, and they study the photo (cross-attention). At the end, each detective either names one suspect with a location or says "nothing for me". Grading pairs each real suspect with the detective whose report fits best.

## How it works

Let \( y = \{y_1, \dots, y_M\} \) be the ground-truth objects, padded with \( \varnothing \) to size \( N \), and \( \hat{y} = \{\hat{y}_1, \dots, \hat{y}_N\} \) the predictions. Find the permutation \( \hat{\sigma} \) of \( N \) elements with lowest total matching cost:

$$
\hat{\sigma} = \operatorname*{arg\,min}_{\sigma \in \mathfrak{S}_N} \sum_{i=1}^{N} \mathcal{L}_{\text{match}}\big(y_i, \hat{y}_{\sigma(i)}\big)
$$

For a real object \( y_i = (c_i, b_i) \) with class \( c_i \) and box \( b_i \), the cost is \( -\hat{p}_{\sigma(i)}(c_i) + \lambda_{L1}\lVert b_i - \hat{b}_{\sigma(i)}\rVert_1 + \lambda_{\text{giou}}\big(-\operatorname{GIoU}(b_i, \hat{b}_{\sigma(i)})\big) \): low when the prediction is confident in the right class and its box is close. The **Hungarian algorithm** (Kuhn 1955; Munkres 1957) solves this assignment exactly in \( O(N^3) \).

Then the loss on the matched pairs:

$$
\mathcal{L} = \sum_{i=1}^{N}\Big[-\log \hat{p}_{\hat{\sigma}(i)}(c_i) + \mathbf{1}[c_i \ne \varnothing]\,\big(\lambda_{L1}\lVert b_i - \hat{b}_{\hat{\sigma}(i)}\rVert_1 + \lambda_{\text{giou}}\,(1 - \operatorname{GIoU})\big)\Big]
$$

with \( \lambda_{L1} = 5 \), \( \lambda_{\text{giou}} = 2 \), and the \( \varnothing \) class down-weighted by 0.1 because most slots are empty. Boxes are normalised \( (c_x, c_y, w, h) \in [0,1] \). The same loss is applied after every decoder layer (auxiliary losses).

**GIoU** (generalised IoU) with \( C \) the smallest box enclosing both \( A \) and \( B \):

$$
\operatorname{GIoU}(A, B) = \operatorname{IoU}(A, B) - \frac{|C \setminus (A \cup B)|}{|C|}
$$

It ranges from −1 to 1 and keeps decreasing as non-overlapping boxes move apart, so it gives a useful gradient where IoU is flat at 0.

**Why no NMS?** A duplicate prediction cannot be matched (each ground truth is used once), so it is trained toward \( \varnothing \). The loss itself penalises duplicates, and query self-attention gives the model the means to avoid them.

## Worked example: Hungarian vs greedy

Four queries, two ground-truth objects (cat, dog). Matching costs (lower is better):

```diagram
{"type":"matrix","title":"Matching cost: queries × ground truth","rows":["q1","q2","q3","q4"],"cols":["cat","dog"],"scale":"heat","digits":1,
 "values":[[0.1,0.2],[0.3,0.9],[0.6,0.5],[0.8,0.7]],
 "steps":[
  {"hl":[[0,0],[2,1]],"note":"Greedy: cat grabs its cheapest query q1 (0.1); dog must take the best remaining, q3 (0.5). Total 0.6."},
  {"hl":[[1,0],[0,1]],"note":"Hungarian: cat → q2 (0.3), dog → q1 (0.2). Total 0.5, the global optimum. q3 and q4 are trained to predict ∅."}]}
```

GIoU: \( A = (0,0,2,2) \), \( B = (3,0,5,2) \). IoU = 0. \( C = (0,0,5,2) \), area 10; union 8; GIoU \( = 0 - 2/10 = -0.2 \). Move \( B \) to \( (6,0,8,2) \): \( C \) area 16, GIoU \( = -8/16 = -0.5 \). IoU says "equally bad"; GIoU says "worse", so gradients pull boxes together.

> [!TRY]
> Solve the assignment exactly with SciPy and compute GIoU (NumPy + SciPy).
>
> ```python
> import numpy as np
> from scipy.optimize import linear_sum_assignment
>
> cost = np.array([[0.1, 0.2],     # rows: queries q1..q4, cols: cat, dog
>                  [0.3, 0.9],
>                  [0.6, 0.5],
>                  [0.8, 0.7]])
> rows, cols = linear_sum_assignment(cost)          # works for rectangular matrices
> for r, c in zip(rows, cols):
>     print(f"{['cat', 'dog'][c]} -> q{r + 1} (cost {cost[r, c]})")
> print("Hungarian total:", cost[rows, cols].sum())  # 0.5
>
> def giou(a, b):                                    # boxes as x1, y1, x2, y2
>     ix = max(0, min(a[2], b[2]) - max(a[0], b[0])); iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
>     inter = ix * iy
>     area = lambda x: (x[2] - x[0]) * (x[3] - x[1])
>     union = area(a) + area(b) - inter
>     c = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
>     return inter / union - (area(c) - union) / area(c)
>
> print(giou((0, 0, 2, 2), (3, 0, 5, 2)), giou((0, 0, 2, 2), (6, 0, 8, 2)))   # -0.2 -0.5
> print(giou((0, 0, 2, 2), (0, 0, 2, 2)))                                     # 1.0
> ```

## In code

```python
import torch
from torchvision.ops import generalized_box_iou
from scipy.optimize import linear_sum_assignment

def hungarian_match(prob, pred_boxes, gt_labels, gt_boxes, w_l1=5.0, w_giou=2.0):
    # prob: (N, C+1) softmax over classes incl. no-object; boxes as normalised x1,y1,x2,y2
    cost_cls = -prob[:, gt_labels]                                  # (N, M)
    cost_l1 = torch.cdist(pred_boxes, gt_boxes, p=1)                # (N, M)
    cost_giou = -generalized_box_iou(pred_boxes, gt_boxes)          # (N, M)
    C = cost_cls + w_l1 * cost_l1 + w_giou * cost_giou
    q_idx, g_idx = linear_sum_assignment(C.detach().cpu().numpy())
    return torch.as_tensor(q_idx), torch.as_tensor(g_idx)          # matched pairs

N, num_classes = 100, 91
prob = torch.randn(N, num_classes + 1).softmax(-1)
xy = torch.rand(N, 2) * 0.5
pred = torch.cat([xy, xy + 0.3], dim=1)                             # valid boxes (x2 > x1)
gt = torch.tensor([[0.1, 0.1, 0.4, 0.5], [0.5, 0.2, 0.9, 0.8]])
print(hungarian_match(prob, pred, torch.tensor([17, 18]), gt))
```

> [!PITFALL]
> Original DETR needed **500 epochs** on COCO (a Faster R-CNN schedule is 36 or fewer) to reach 42 AP with ResNet-50, and it was weak on small objects (single-scale stride-32 features, quadratic attention cost prevents using high-resolution maps). Do not use vanilla DETR as a modern baseline; use a Deformable-DETR-family model.

> [!DEEP] How the DETR family got fast and accurate
> **Why vanilla DETR converges slowly.** At initialisation, cross-attention spreads almost uniformly over all \( HW \) image tokens, so each query must learn from scratch where to look. Also, early Hungarian matching is unstable: the same object is matched to different queries in different epochs, giving inconsistent targets.
>
> **Deformable DETR** (Zhu et al., 2021): each query attends to only \( K = 4 \) sampled points per head per feature level around a predicted reference point, with learned offsets. Cost becomes linear in the number of queries, multi-scale features become affordable, and training drops to ~50 epochs with better small-object AP.
>
> **Queries as anchors.** Conditional DETR and DAB-DETR (2022) made each query carry an explicit reference box that is refined layer by layer, giving queries a spatial prior. This quietly reintroduced anchors, but learned ones.
>
> **Denoising training.** DN-DETR (2022) feeds noised ground-truth boxes as extra queries and trains the decoder to reconstruct the originals, which bypasses matching instability. **DINO** (Zhang et al., "DINO: DETR with Improved DeNoising Anchor Boxes", 2022; unrelated to self-supervised DINO) combined contrastive denoising, mixed query selection and look-forward-twice refinement, reaching 63.3 AP on COCO with a large backbone.
>
> **One-to-many helps training.** Pure one-to-one matching gives each object only one positive query, a sparse signal. H-DETR, Group DETR and Co-DETR add auxiliary one-to-many branches during training only; YOLOv10 imported the same idea into CNN detectors.
>
> **Open-vocabulary detection.** OWL-ViT (2022) and Grounding DINO (2023) replace the fixed class head with similarity to text embeddings, so you can detect "red umbrella" without training on it. SAM 3 (2025) extends this to segmentation and tracking of every instance of a concept.

> [!REMEMBER]
> - DETR = backbone + transformer encoder–decoder + N learned queries; output is a set.
> - Hungarian matching gives a one-to-one assignment; unmatched queries learn \( \varnothing \), so duplicates are penalised and NMS is unnecessary.
> - Loss = class CE + 5·L1 + 2·GIoU on matched pairs; slow convergence fixed by deformable attention, reference boxes and denoising.

### Check yourself
- Why does DETR not need NMS? :: One-to-one Hungarian matching trains duplicate predictions toward "no object", and query self-attention lets queries coordinate.
- What does the Hungarian algorithm compute here? :: The minimum-total-cost one-to-one assignment between predictions and ground-truth objects, in O(N³).
- Why use GIoU in the loss instead of IoU? :: IoU is 0 and flat for any non-overlapping pair; GIoU keeps decreasing with distance, giving a gradient.
- Name two weaknesses of the original DETR. :: Very slow convergence (500 epochs) and poor small-object accuracy due to single-scale coarse features.
- What is Deformable DETR's key change? :: Each query attends to a few learned sampling points around a reference point across multiple scales instead of all pixels.

### Flashcards
- DETR (2020) :: End-to-end detection as set prediction: CNN + transformer + 100 object queries + Hungarian matching loss.
- Object queries :: Learned decoder input embeddings, each producing at most one detection.
- Hungarian matching cost :: −p̂(class) + λ_L1·L1(box) − λ_giou·GIoU(box); λ_L1 = 5, λ_giou = 2.
- No-object class :: Prediction for unmatched queries; down-weighted ×0.1 in DETR's loss.
- GIoU formula :: IoU − |C \ (A ∪ B)| / |C|, C = smallest enclosing box; range [−1, 1].
- Deformable DETR :: Sparse multi-scale attention to K learned points; ~10× fewer epochs than DETR.
- DN-DETR / DINO (detection) :: Denoising queries of noised GT boxes stabilise training; DINO reached 63.3 COCO AP.

# Segmentation: semantic, instance, panoptic and SAM
<!-- mins: 17 | tags: segmentation, fcn, unet, mask-rcnn, panoptic, sam -->

> [!TLDR]
> Segmentation labels pixels. **Semantic** segmentation gives every pixel a class (FCN, U-Net, DeepLab), **instance** segmentation gives a separate mask per object (Mask R-CNN), and **panoptic** does both at once (stuff + things, scored by PQ). **SAM** (2023) changed the game by making segmentation *promptable*: one heavy image encoding, then a tiny decoder turns any click or box into masks in milliseconds; SAM 2 added video and SAM 3 added text concepts.

## The problem

A box around a person includes background pixels; a self-driving car, a medical scan or a photo editor needs the exact outline. Segmentation is classification at every pixel, so the output must be the same resolution as the input, but CNN backbones shrink resolution by 32× to gain context. We need both: **what** (deep, coarse features) and **where** (shallow, fine features).

## The intuition

```diagram
{"type":"compare","title":"Three segmentation tasks","cols":[
 {"title":"Semantic","points":["Class per pixel","Two touching people = one blob","Metric: mIoU"],"verdict":"FCN, U-Net, DeepLab"},
 {"title":"Instance","points":["Mask per object (things only)","Separates touching people","Metric: mask AP"],"verdict":"Mask R-CNN"},
 {"title":"Panoptic","points":["Every pixel: class + instance id","Stuff (sky, road) + things","Metric: PQ"],"verdict":"Mask2Former","hl":true}]}
```

The core architectural idea is the **encoder–decoder with skip connections**: the encoder compresses to get context, the decoder upsamples back, and skip connections hand the decoder the fine spatial detail it lost.

> [!ANALOGY]
> The encoder is a satellite photo: it tells you "this is a city". The decoder is redrawing a street map at full detail. Skip connections are the old street-level photos you keep beside you while redrawing, so the lines land in exactly the right places.

## How it works

**FCN** (Long, Shelhamer, Darrell, "Fully Convolutional Networks for Semantic Segmentation", 2015) replaced a classifier's fully connected layers with 1×1 convolutions so it outputs a coarse class map for any input size, then upsampled with learned **transposed convolutions** and fused skips from earlier layers (FCN-8s). A transposed conv with input size \( n \), kernel \( k \), stride \( s \), padding \( p \) outputs

$$
n_{\text{out}} = (n - 1)\,s - 2p + k
$$

**U-Net** (Ronneberger, Fischer, Brox, 2015) made the decoder symmetric to the encoder and **concatenated** encoder features at each scale. Designed for biomedical images with only ~30 training images (plus heavy elastic augmentation), it is still the default for medical segmentation and is the denoiser backbone of diffusion models.

**DeepLab** (Chen et al., 2015–2018) kept resolution high with **atrous (dilated) convolution**: a 3×3 kernel with dilation \( r \) samples pixels \( r \) apart, covering a \( (2r+1)^2 \) area with 9 weights. ASPP runs several dilation rates in parallel for multi-scale context.

**Loss.** Per-pixel cross-entropy, averaged over pixels. For thin or rare structures add **Dice loss**, which directly optimises overlap:

$$
\mathcal{L}_{\text{Dice}} = 1 - \frac{2\sum_i p_i g_i}{\sum_i p_i + \sum_i g_i}
$$

\( p_i \in [0,1] \) is the predicted foreground probability at pixel \( i \), \( g_i \in \{0,1\} \) the ground truth. Dice ignores the (huge) number of true-negative background pixels.

**Metrics.** Per class, \( \text{IoU}_c = \text{TP}_c / (\text{TP}_c + \text{FP}_c + \text{FN}_c) \); **mIoU** averages over classes. **Panoptic Quality** (Kirillov et al., "Panoptic Segmentation", 2019) matches predicted and true segments at IoU > 0.5 (which makes matching unique) and computes

$$
\text{PQ} = \underbrace{\frac{\sum_{(p,g)\in \text{TP}} \text{IoU}(p,g)}{|\text{TP}|}}_{\text{SQ: segmentation quality}} \times \underbrace{\frac{|\text{TP}|}{|\text{TP}| + \tfrac{1}{2}|\text{FP}| + \tfrac{1}{2}|\text{FN}|}}_{\text{RQ: recognition quality}}
$$

**Instance segmentation: Mask R-CNN** (2017) adds to Faster R-CNN a small FCN that predicts a 28×28 mask per RoI and per class (sigmoid, not softmax), so masks and classes do not compete. **Mask2Former** (Cheng et al., 2022) unified all three tasks: \( N \) queries each predict a class and a mask, with cross-attention restricted to the query's current mask region.

**SAM** (Kirillov et al., "Segment Anything", 2023) defines a *promptable* task: given an image and a prompt (points, box, rough mask), return a valid mask.

```diagram
{"type":"flow","title":"Segment Anything (SAM)","nodes":[
 {"id":"img","label":"Image 1024×1024","kind":"tensor","col":0,"row":0},
 {"id":"enc","label":"Image encoder","sub":"MAE-pretrained ViT-H, once per image","col":1,"row":0},
 {"id":"emb","label":"Image embedding","sub":"256 × 64 × 64","kind":"tensor","col":2,"row":0},
 {"id":"pr","label":"Prompts","sub":"points, box, mask","kind":"actor","col":0,"row":1},
 {"id":"pe","label":"Prompt encoder","sub":"positional + type embeddings","col":1,"row":1},
 {"id":"dec","label":"Mask decoder","sub":"2 two-way attention layers, ~50 ms","col":2,"row":1,"hl":true},
 {"id":"out","label":"3 masks + IoU scores","sub":"whole, part, subpart","kind":"tensor","col":2,"row":2}],
 "edges":[{"from":"img","to":"enc"},{"from":"enc","to":"emb"},{"from":"pr","to":"pe"},{"from":"pe","to":"dec"},{"from":"emb","to":"dec"},{"from":"dec","to":"out"}],
 "caption":"The expensive encoder runs once; every new click only reruns the tiny decoder, which is what makes SAM interactive."}
```

A single click is ambiguous (shirt or whole person?), so SAM outputs **three masks** with predicted IoU scores and trains with the minimum loss over the three. Training data came from a three-stage **data engine** (assisted manual → semi-automatic → fully automatic), producing SA-1B: 1.1 billion masks on 11 million images.

**SAM 2** (Ravi et al., 2024) treats an image as a one-frame video and adds a **memory bank** of past frames and predictions, so a click on frame 1 propagates a mask through the video. **SAM 3** (Meta, November 2025) adds **Promptable Concept Segmentation**: give a noun phrase ("yellow school bus") or an image exemplar and it detects, segments and tracks *every* matching instance, trained on a data engine with about 4 million unique concept labels.

## Worked example

**mIoU vs pixel accuracy.** 100 pixels, 3 classes, confusion matrix (rows = truth, columns = prediction):

| | pred 0 | pred 1 | pred 2 |
|---|---|---|---|
| true 0 | 50 | 2 | 3 |
| true 1 | 5 | 30 | 5 |
| true 2 | 0 | 4 | 1 |

- Class 0: TP 50, FP \( 55 - 50 = 5 \), FN \( 55 - 50 = 5 \): IoU \( = 50/60 = 0.833 \)
- Class 1: TP 30, FP \( 36 - 30 = 6 \), FN \( 40 - 30 = 10 \): IoU \( = 30/46 = 0.652 \)
- Class 2: TP 1, FP \( 9 - 1 = 8 \), FN \( 5 - 1 = 4 \): IoU \( = 1/13 = 0.077 \)

mIoU \( = 0.521 \), but pixel accuracy is \( 81/100 = 0.81 \). Pixel accuracy hides the near-total failure on the rare class.

**Dice vs IoU.** Prediction 50 px, truth 40 px, overlap 30 px: Dice \( = 60/90 = 0.667 \), IoU \( = 30/60 = 0.5 \). In general Dice \( = 2\,\text{IoU}/(1 + \text{IoU}) \).

**PQ.** 3 matched segments with IoU 0.9, 0.8, 0.7; 1 FP; 2 FN. SQ \( = 2.4/3 = 0.8 \), RQ \( = 3/(3 + 0.5 + 1) = 0.667 \), PQ \( = 0.533 \).

**Transposed conv.** \( n = 7, k = 4, s = 2, p = 1 \): \( 6 \cdot 2 - 2 + 4 = 14 \). Exactly doubles the size.

> [!TRY]
> Segmentation metrics from a confusion matrix (NumPy). Check the worked numbers, then try making class 2 even rarer.
>
> ```python
> import numpy as np
>
> def confusion(gt, pred, K):                       # gt, pred: integer label maps of the same shape
>     return np.bincount(K * gt.ravel() + pred.ravel(), minlength=K * K).reshape(K, K)
>
> def seg_metrics(cm):
>     tp = np.diag(cm).astype(float)
>     fp = cm.sum(0) - tp; fn = cm.sum(1) - tp
>     iou = tp / (tp + fp + fn)
>     return iou, iou.mean(), tp.sum() / cm.sum()
>
> cm = np.array([[50, 2, 3], [5, 30, 5], [0, 4, 1]])
> iou, miou, acc = seg_metrics(cm)
> print("IoU per class", iou.round(3), "mIoU", round(miou, 3), "pixel acc", acc)
>
> rng = np.random.default_rng(0)
> gt = rng.integers(0, 3, size=(64, 64)); pred = gt.copy()
> flip = rng.random(gt.shape) < 0.2; pred[flip] = rng.integers(0, 3, size=flip.sum())
> print("random-noise example mIoU:", round(seg_metrics(confusion(gt, pred, 3))[1], 3))
>
> def dice(p, g, eps=1e-6):
>     return (2 * (p * g).sum() + eps) / (p.sum() + g.sum() + eps)
> p = np.zeros(100); p[:50] = 1; g = np.zeros(100); g[20:60] = 1      # 50 px, 40 px, overlap 30
> print("Dice", round(dice(p, g), 3), "IoU", (p * g).sum() / np.maximum(p, g).sum())
>
> ious = np.array([0.9, 0.8, 0.7]); n_fp, n_fn = 1, 2
> sq = ious.mean(); rq = len(ious) / (len(ious) + 0.5 * n_fp + 0.5 * n_fn)
> print("SQ", round(sq, 3), "RQ", round(rq, 3), "PQ", round(sq * rq, 3))
> ```

## In code

```python
import torch, torch.nn as nn

def block(ci, co):
    return nn.Sequential(nn.Conv2d(ci, co, 3, padding=1), nn.BatchNorm2d(co), nn.ReLU(inplace=True),
                         nn.Conv2d(co, co, 3, padding=1), nn.BatchNorm2d(co), nn.ReLU(inplace=True))

class TinyUNet(nn.Module):
    def __init__(self, in_ch=3, n_classes=4, c=32):
        super().__init__()
        self.e1, self.e2, self.mid = block(in_ch, c), block(c, 2 * c), block(2 * c, 4 * c)
        self.pool = nn.MaxPool2d(2)
        self.up2 = nn.ConvTranspose2d(4 * c, 2 * c, 2, stride=2)   # doubles H, W
        self.d2 = block(4 * c, 2 * c)                                # 2c (skip) + 2c (up) channels in
        self.up1 = nn.ConvTranspose2d(2 * c, c, 2, stride=2)
        self.d1 = block(2 * c, c)
        self.head = nn.Conv2d(c, n_classes, 1)                       # per-pixel class logits

    def forward(self, x):                        # x: (B, 3, H, W)
        s1 = self.e1(x)                          # (B, c, H, W)
        s2 = self.e2(self.pool(s1))              # (B, 2c, H/2, W/2)
        m = self.mid(self.pool(s2))              # (B, 4c, H/4, W/4)
        x = self.d2(torch.cat([self.up2(m), s2], 1))   # (B, 2c, H/2, W/2)  skip by concatenation
        x = self.d1(torch.cat([self.up1(x), s1], 1))   # (B, c, H, W)
        return self.head(x)                      # (B, n_classes, H, W)

net = TinyUNet()
logits = net(torch.randn(2, 3, 64, 64))
target = torch.randint(0, 4, (2, 64, 64))       # (B, H, W) class index per pixel
print(logits.shape, nn.functional.cross_entropy(logits, target).item())
```

> [!PITFALL]
> Transposed convolutions with kernel size not divisible by the stride produce **checkerboard artifacts** (uneven overlap of the kernel footprints; Odena et al., "Deconvolution and Checkerboard Artifacts", 2016). Bilinear upsampling followed by a regular conv is a safe default.

> [!PITFALL]
> SAM (v1 and v2) segments *things*, not *categories*: its masks carry no class label. To get "all the cars", pair it with a detector (e.g. Grounding DINO → boxes → SAM) or use SAM 3's concept prompts.

> [!DEEP] Expert notes on segmentation
> **Resolution is the core tension.** Semantic segmentation wants stride 8 or better, but full-resolution deep features are expensive. Solutions: dilated backbones (DeepLab; beware "gridding" artifacts when dilation rates share a common factor), encoder–decoders with skips (U-Net, FPN-based heads), or transformers whose mask queries attend to high-resolution features only where needed (Mask2Former).
>
> **Losses for imbalance and boundaries.** Medical and remote-sensing data often have foreground under 1% of pixels: combine CE with Dice or focal loss; use boundary-aware losses or deep supervision for thin structures. SAM itself trains with a 20:1 mix of focal and Dice loss.
>
> **Why SAM's design works.** Amortisation: the ViT-H encoder (MAE-pretrained) costs ~0.15 s on a GPU but runs once; the prompt encoder and two-layer decoder are cheap enough to run in a browser per click. The data engine is the real contribution: model-in-the-loop annotation went from ~34 s per mask in the manual stage to fully automatic generation, yielding 400× more masks than any prior dataset. Lightweight variants (MobileSAM, EfficientSAM, EfficientViT-SAM) distil the encoder for edge use.
>
> **Universal architectures.** Mask2Former showed one query-based model can match specialised ones across semantic, instance and panoptic benchmarks; OneFormer trained one model for all three with a task token. Open-vocabulary variants replace class logits with similarity to CLIP text embeddings.
>
> **Video and concepts.** SAM 2's streaming memory attention conditions each frame on a memory of past frames' features and predictions, handling occlusion and re-appearance. SAM 3 decouples recognising whether a concept is present from localising each instance, and uses hard negative phrases in training so "a red car" does not fire on a blue car.

> [!REMEMBER]
> - Semantic = class per pixel (mIoU); instance = mask per object (mask AP); panoptic = both (PQ = SQ × RQ).
> - Encoder–decoder + skip connections recovers spatial detail; U-Net concatenates, FCN adds.
> - SAM: heavy encoder once, tiny prompt-conditioned decoder per click, 3 masks for ambiguity; SAM 2 = video memory; SAM 3 = noun-phrase concepts.

### Check yourself
- Why is mIoU preferred over pixel accuracy? :: Pixel accuracy is dominated by large classes; mIoU weights each class equally, exposing failures on rare classes.
- What does a skip connection give a segmentation decoder? :: High-resolution spatial detail from early encoder layers that was lost by downsampling.
- What is the output size of a transposed conv with n = 7, k = 4, s = 2, p = 1? :: (7 − 1)·2 − 2 + 4 = 14.
- Why does SAM output three masks for one click? :: A single point is ambiguous (subpart, part, whole object); predicting three masks with IoU scores and training on the best avoids averaging them into a blur.
- What does SAM 3 add over SAM 2? :: Concept prompts (noun phrases or image exemplars) that find, segment and track all matching instances, not just the one you clicked.

### Flashcards
- FCN (2015) :: Classifier converted to fully convolutional net; transposed-conv upsampling with skip fusion for semantic segmentation.
- U-Net (2015) :: Symmetric encoder–decoder with skip concatenation at every scale; medical imaging default, diffusion denoiser backbone.
- Atrous (dilated) convolution :: Kernel with gaps of rate r; covers (2r+1)² area with 9 weights, keeps resolution.
- Dice loss :: 1 − 2Σpg / (Σp + Σg); robust to foreground/background imbalance.
- Panoptic Quality :: PQ = SQ × RQ; SQ = mean IoU of matched segments, RQ = TP / (TP + ½FP + ½FN).
- Mask R-CNN mask head :: Per-RoI 28×28 binary mask per class with sigmoid, decoupled from classification.
- SAM (2023) :: Promptable segmentation: ViT-H encoder once, light decoder per prompt, 3 masks; trained on SA-1B (1.1B masks, 11M images).
- SAM 2 (2024) :: Extends SAM to video with a memory bank of past frames for mask propagation.

# Vision Transformers in depth: ViT, DeiT and Swin
<!-- mins: 18 | tags: vit, deit, swin, transformers, attention -->

> [!TLDR]
> ViT (Dosovitskiy et al., 2020) cuts an image into 16×16 patches, linearly embeds each as a token, adds a class token and position embeddings, and runs a standard Transformer encoder. With little inductive bias it needs lots of data (JFT-300M) to beat CNNs; **DeiT** (2021) made it work on ImageNet alone with strong augmentation and distillation. **Swin** (2021) restored locality and hierarchy with shifted windows, making transformers practical for detection and segmentation.

## The problem

Self-attention over pixels is hopeless: a 224×224 image has 50,176 pixels, and attention cost grows with the square of the token count (about 2.5 billion pairs per layer). Transformers had conquered language; to use them on images we need far fewer, more meaningful tokens.

## The intuition

Treat an image like a sentence of "visual words". Each 16×16 patch becomes one token; a 224×224 image becomes a sequence of 196 tokens. From there, it is exactly the encoder you know from LLMs.

```diagram
{"type":"stack","title":"ViT-B/16 forward pass","layers":[
 {"label":"Linear head on final [CLS] token","sub":"1000 classes","tag":"out"},
 {"label":"LayerNorm"},
 {"label":"12 × (x + MSA(LN(x)); x + MLP(LN(x)))","sub":"D = 768, 12 heads","hl":true},
 {"label":"Add learned position embeddings","sub":"197 × 768"},
 {"label":"Prepend [CLS] token","sub":"196 → 197 tokens"},
 {"label":"Linear patch embedding","sub":"768 → 768 per patch"},
 {"label":"Split into 16×16 patches","sub":"14 × 14 = 196","tag":"in"}],
 "side":[{"label":"Tokenisation","from":3,"to":6},{"label":"Encoder","from":0,"to":2}]}
```

> [!ANALOGY]
> A CNN reads an image like a person scanning with a magnifying glass, building up from local detail. A ViT tears the image into a jigsaw of 196 pieces, lays them all on a table, and lets every piece look at every other piece from layer one. It is more flexible, but it has to learn from data that neighbouring pieces usually belong together.

## How it works

**Patch embedding.** An image \( x \in \mathbb{R}^{H \times W \times C} \) is reshaped into \( N = HW/P^2 \) patches of size \( P \times P \times C \), each flattened and projected by \( E \in \mathbb{R}^{(P^2 C) \times D} \):

$$
z_0 = \big[\,x_{\text{cls}};\; x_p^1 E;\; x_p^2 E;\; \dots;\; x_p^N E\,\big] + E_{\text{pos}}, \qquad E_{\text{pos}} \in \mathbb{R}^{(N+1)\times D}
$$

\( x_p^i \) is the \( i \)-th flattened patch, \( x_{\text{cls}} \) a learned class token, \( D \) the model width, \( E_{\text{pos}} \) learned position embeddings. In practice the patch embedding is a `Conv2d` with kernel = stride = \( P \).

**Encoder.** \( L \) pre-norm blocks: \( z' = z + \text{MSA}(\text{LN}(z)) \), \( z = z' + \text{MLP}(\text{LN}(z')) \) with a GELU MLP of width \( 4D \). The output at the class token position, after a final LayerNorm, feeds the classifier. (Global average pooling over patch tokens works equally well with the right learning rate.)

**Sizes.** ViT-B/16: \( L = 12, D = 768 \), 12 heads, 86M params. ViT-L/16: 24 layers, \( D = 1024 \), 307M. ViT-H/14: 32 layers, \( D = 1280 \), 632M. "/16" is the patch size; smaller patches mean more tokens and more compute.

**Data hunger.** Trained on ImageNet-1k alone, ViT-B underperformed comparable ResNets. Pretrained on ImageNet-21k (14M images) it matched them, and on JFT-300M it beat them (ViT-H/14 reached 88.6% on ImageNet). The paper's conclusion: "large scale training trumps inductive bias".

**DeiT** (Touvron et al., "Training data-efficient image transformers & distillation through attention", 2021) trained ViT-B on ImageNet-1k only to 81.8% in under three days on one 8-GPU machine, using RandAugment, mixup, CutMix, random erasing, stochastic depth, repeated augmentation and AdamW. It also added a **distillation token**: a second learned token whose output is trained to match a CNN teacher's (RegNetY) hard predictions, reaching about 83.4%. The CNN teacher passes on its inductive bias through its labels.

**Swin** (Liu et al., "Swin Transformer: Hierarchical Vision Transformer using Shifted Windows", 2021) computes attention only inside non-overlapping \( M \times M \) windows (\( M = 7 \)), with 4×4 patches and **patch merging** (concatenate 2×2 neighbours, project \( 4C \to 2C \)) between stages. That yields a CNN-like pyramid at strides 4, 8, 16, 32 that plugs into FPN, Mask R-CNN and UPerNet. Alternate blocks **shift** the windows by \( \lfloor M/2 \rfloor \) so information crosses window borders. For an \( h \times w \) token map with \( C \) channels:

$$
\Omega(\text{MSA}) = 4hwC^2 + 2(hw)^2C, \qquad \Omega(\text{W-MSA}) = 4hwC^2 + 2M^2hwC
$$

The first term is the Q, K, V and output projections; the second is the attention matrix products. Global attention is quadratic in \( hw \); windowed attention is linear.

```diagram
{"type":"matrix","title":"Swin windows on an 8×8 token map (M = 4)","values":[[1,1,1,1,2,2,2,2],[1,1,1,1,2,2,2,2],[1,1,1,1,2,2,2,2],[1,1,1,1,2,2,2,2],[3,3,3,3,4,4,4,4],[3,3,3,3,4,4,4,4],[3,3,3,3,4,4,4,4],[3,3,3,3,4,4,4,4]],"scale":"heat",
 "steps":[
  {"note":"Layer l: four regular 4×4 windows. Tokens attend only within their own window, so windows never exchange information."},
  {"values":[[1,1,2,2,2,2,3,3],[1,1,2,2,2,2,3,3],[4,4,5,5,5,5,6,6],[4,4,5,5,5,5,6,6],[4,4,5,5,5,5,6,6],[4,4,5,5,5,5,6,6],[7,7,8,8,8,8,9,9],[7,7,8,8,8,8,9,9]],"hl":[[2,2],[2,5],[5,2],[5,5]],
   "note":"Layer l+1: windows shifted by M/2 = 2. Window 5 contains tokens from all four old windows, so information now crosses borders. A cyclic shift plus attention mask keeps the cost at four 4×4 windows."}]}
```

## Worked example

**Token count.** 224×224 with \( P = 16 \): \( 14 \times 14 = 196 \) patches, each \( 16 \cdot 16 \cdot 3 = 768 \) numbers, plus the class token: 197 tokens. Patch embedding: \( 768 \cdot 768 + 768 = 590{,}592 \) params. Position embeddings: \( 197 \times 768 = 151{,}296 \).

**Where the FLOPs go** (one ViT-B layer, multiply-accumulates): attention scores \( QK^\top \) and \( AV \) each cost \( N^2 D = 197^2 \cdot 768 \approx 29.8 \)M; Q/K/V/output projections \( 4ND^2 \approx 465 \)M; MLP \( 8ND^2 \approx 930 \)M. At 224 px, the "quadratic" attention part is only about **4%** of the layer. At 1024 px (\( N = 4097 \)) it is about **47%**. Quadratic cost bites at high resolution, which is exactly where detection and segmentation live.

**Swin stage 1** (\( h = w = 56, C = 96, M = 7 \)): global MSA \( = 115.6\text{M} + 1888.2\text{M} \approx 2.0 \) GFLOPs; window MSA \( = 115.6\text{M} + 29.5\text{M} \approx 0.145 \) G. About 14× cheaper.

> [!TRY]
> Patchify an image with reshapes and verify it equals the "conv with stride P" view; then compute the cost numbers (NumPy).
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> H = W = 224; P = 16; C = 3; D = 768
> img = rng.normal(size=(C, H, W))                               # (C, H, W)
> patches = img.reshape(C, H // P, P, W // P, P).transpose(1, 3, 0, 2, 4).reshape(-1, C * P * P)
> print("patches:", patches.shape)                               # (196, 768)
>
> E = rng.normal(size=(C * P * P, D)) * 0.02                     # linear patch embedding
> tokens = patches @ E                                           # (196, D)
> k = E.T.reshape(D, C, P, P)                                    # same weights viewed as conv kernels
> conv_out = np.einsum("dcij,cij->d", k, img[:, :P, :P])         # conv at the top-left position
> print("conv == linear on patch 0:", np.allclose(conv_out, tokens[0]))
>
> def vit_layer_macs(N, D):
>     return {"attn (QK^T + AV)": 2 * N * N * D, "proj (QKVO)": 4 * N * D * D, "mlp": 8 * N * D * D}
> for res in (224, 1024):
>     N = (res // P) ** 2 + 1
>     m = vit_layer_macs(N, D); tot = sum(m.values())
>     print(res, {k2: f"{v / 1e6:.0f}M" for k2, v in m.items()}, f"attn share {m['attn (QK^T + AV)'] / tot:.0%}")
>
> h = w = 56; C2 = 96; M = 7
> print("global MSA", 4*h*w*C2**2 + 2*(h*w)**2*C2, " window MSA", 4*h*w*C2**2 + 2*M*M*h*w*C2)
> ```

## In code

```python
import torch, torch.nn as nn

class MiniViT(nn.Module):
    def __init__(self, img=224, patch=16, dim=384, depth=6, heads=6, n_classes=1000):
        super().__init__()
        self.patch = nn.Conv2d(3, dim, kernel_size=patch, stride=patch)   # linear embedding per patch
        n = (img // patch) ** 2
        self.cls = nn.Parameter(torch.zeros(1, 1, dim))
        self.pos = nn.Parameter(torch.randn(1, n + 1, dim) * 0.02)
        layer = nn.TransformerEncoderLayer(dim, heads, 4 * dim, activation="gelu",
                                           batch_first=True, norm_first=True)   # pre-norm block
        self.encoder = nn.TransformerEncoder(layer, depth)
        self.norm = nn.LayerNorm(dim)
        self.head = nn.Linear(dim, n_classes)

    def forward(self, x):                                # x: (B, 3, 224, 224)
        x = self.patch(x).flatten(2).transpose(1, 2)    # (B, 196, dim)
        cls = self.cls.expand(x.shape[0], -1, -1)        # (B, 1, dim)
        x = torch.cat([cls, x], dim=1) + self.pos        # (B, 197, dim)
        x = self.encoder(x)                              # (B, 197, dim)
        return self.head(self.norm(x[:, 0]))             # (B, n_classes) from the CLS token

model = MiniViT()
print(model(torch.randn(2, 3, 224, 224)).shape)          # torch.Size([2, 1000])
# Pretrained: torchvision.models.vit_b_16(weights="IMAGENET1K_V1") or timm.create_model("vit_base_patch16_224", pretrained=True)
```

> [!PITFALL]
> Changing input resolution changes the number of patches, so learned position embeddings no longer fit. Standard practice: reshape them to the 2-D grid (14×14), **interpolate bicubically** to the new grid (e.g. 24×24 for 384 px), and fine-tune briefly. Forgetting this either crashes or silently misaligns positions.

> [!PITFALL]
> "ViTs need huge data" is outdated as a blanket claim. With DeiT-style recipes, or self-supervised pretraining (MAE, DINO), ViTs train well on ImageNet-1k. What is true: with *weak* regularisation and *small* data, CNN inductive biases win.

> [!DEEP] What experts know about ViTs
> **What attention learns.** Early ViT layers have heads with both short and long attention distances; with more depth, attention distance grows. Lower layers learn local, conv-like patterns on their own when data is plentiful. Position embeddings learn a 2-D structure (nearby patches get similar embeddings) despite being 1-D vectors.
>
> **Registers.** Darcet et al. ("Vision Transformers Need Registers", ICLR 2024) found that large, well-trained ViTs (supervised, CLIP, DINOv2) repurpose low-information background patches as scratch space for global computation; these tokens get very high norms and create artifacts in attention maps. Appending a few extra learnable "register" tokens (discarded at the output) removes the artifacts and improves dense tasks.
>
> **Flexible resolution.** FlexiViT (2023) trains with randomly sized patches so one model serves many compute budgets. NaViT ("Patch n' Pack", 2023) packs images of different native resolutions and aspect ratios into one sequence with masking; SigLIP 2's NaFlex variant and many VLM encoders use this idea. DINOv3 uses 2-D RoPE (axial rotary embeddings) instead of learned absolute positions, which extrapolates better to new resolutions.
>
> **Scaling.** ViT-22B (Dehghani et al., 2023) used parallel attention/MLP layers and QK-normalisation (LayerNorm on queries and keys) to keep attention logits from exploding. QK-norm is now common in large vision and language transformers.
>
> **Hierarchical vs plain.** Swin, PVT and MViT build pyramids inside the transformer. ViTDet (Li et al., 2022) showed a *plain* ViT backbone, pretrained with MAE, works for detection if you build a simple feature pyramid from its last map and use windowed attention with a few global blocks. Today both designs are used; plain ViTs dominate when pretrained at scale.
>
> **Shape vs texture.** ImageNet CNNs are biased toward texture (Geirhos et al., 2019); ViTs and large language-supervised models are more shape-biased and generally more robust to distribution shift, partly due to architecture and largely due to data and pretraining.

> [!REMEMBER]
> - ViT = patchify (Conv2d with kernel = stride = P) + [CLS] + learned position embeddings + Transformer encoder; 224/16 → 196 + 1 tokens.
> - Low inductive bias: needs big data or DeiT-style augmentation/distillation or self-supervised pretraining.
> - Swin: attention in M×M windows, shifted every other block, patch merging → hierarchical, linear-cost backbone for dense tasks.

### Interview angle

"Why are ViTs data hungry, and how did DeiT fix it?" Say: no locality or translation-equivariance prior, so it must learn those from data; DeiT used heavy augmentation, regularisation (stochastic depth, repeated augmentation) and a distillation token from a CNN teacher. Then add that self-supervised pretraining (MAE, DINO) is the modern answer.

### Check yourself
- How many tokens does ViT-B/16 process for a 384×384 image? :: (384/16)² = 24² = 576 patches + 1 class token = 577.
- Why is ViT's patch embedding equivalent to a convolution? :: A linear map applied to each non-overlapping P×P patch is a Conv2d with kernel size P and stride P.
- What is the role of the distillation token in DeiT? :: A second learned token whose output is trained to match a CNN teacher's predictions, transferring the teacher's inductive bias.
- Why does Swin shift its windows? :: Without shifting, windows never exchange information; shifting by M/2 in alternate blocks creates cross-window connections at the same cost.
- At what point does attention's quadratic cost dominate a ViT layer? :: When N exceeds about 6D (2N²D vs 12ND²); for ViT-B, high resolutions with thousands of tokens.

### Flashcards
- ViT (2020) :: "An Image is Worth 16x16 Words": patch tokens + [CLS] + position embeddings + standard Transformer encoder.
- ViT-B/16 :: 12 layers, width 768, 12 heads, 86M params, 197 tokens at 224 px.
- DeiT (2021) :: Data-efficient ViT trained on ImageNet-1k only with heavy augmentation plus a distillation token; ViT-B 81.8%.
- Swin (2021) :: Hierarchical ViT with shifted window attention (M = 7) and patch merging; linear cost in image size.
- W-MSA complexity :: 4hwC² + 2M²hwC (linear in hw) vs global 4hwC² + 2(hw)²C.
- Position embedding interpolation :: Bicubically resize the 2-D grid of learned position embeddings when changing resolution.
- Registers (2024) :: Extra tokens that absorb global computation and remove high-norm artifact tokens in ViT attention maps.

# Representation learning and metric learning
<!-- mins: 15 | tags: metric-learning, triplet-loss, contrastive-loss, embeddings, arcface -->

> [!TLDR]
> Metric learning trains an encoder so that **distance in embedding space means semantic dissimilarity**: same identity close, different identity far. Contrastive loss (2006) pulls positive pairs together and pushes negatives beyond a margin; triplet loss (FaceNet, 2015) asks an anchor to be closer to its positive than to its negative by a margin, and lives or dies by **hard-negative mining**. Margin-based softmax losses (ArcFace) are the modern face-recognition default, and the contrastive idea grows into self-supervised learning and CLIP.

## The problem

A classifier with a fixed softmax over 1000 classes cannot recognise class 1001. Face verification, person re-identification, product search and deduplication all face **open-set** problems: millions of identities, most never seen in training, and new ones arriving daily. We need a function that maps any input to a vector, so that "same or different?" becomes "is the distance small?", and new identities need no retraining.

## The intuition

```diagram
{"type":"flow","title":"Triplet network: one encoder, three inputs","nodes":[
 {"id":"a","label":"Anchor","sub":"Alice, photo 1","kind":"tensor","col":0,"row":0},
 {"id":"p","label":"Positive","sub":"Alice, photo 2","kind":"tensor","col":0,"row":1},
 {"id":"n","label":"Negative","sub":"Bob","kind":"tensor","col":0,"row":2},
 {"id":"f","label":"Shared encoder f","sub":"same weights","col":1,"row":1,"hl":true},
 {"id":"l","label":"Triplet loss","sub":"d(a,p) + α < d(a,n)","col":2,"row":1}],
 "edges":[{"from":"a","to":"f"},{"from":"p","to":"f"},{"from":"n","to":"f"},{"from":"f","to":"l","label":"3 embeddings"}],
 "caption":"Weight sharing guarantees all inputs land in the same space; the loss only cares about relative distances."}
```

> [!ANALOGY]
> Think of seating guests at a huge party. You do not need a seating chart for every possible guest; you only need a rule: relatives sit near each other, strangers sit at least a few tables apart. A new guest is placed by the same rule and automatically ends up near their family.

## How it works

Let \( f \) be the encoder, usually followed by L2 normalisation so embeddings lie on the unit sphere, and \( d(u, v) = \lVert f(u) - f(v) \rVert_2 \).

**Contrastive (pairwise) loss** (Hadsell, Chopra, LeCun, "Dimensionality Reduction by Learning an Invariant Mapping", 2006). For a pair with label \( y = 1 \) (similar) or \( y = 0 \) (dissimilar) and margin \( m \):

$$
\mathcal{L} = y\, d^2 + (1 - y)\, \max(0,\, m - d)^2
$$

Similar pairs are pulled together; dissimilar pairs are pushed apart only until they are \( m \) away. Without the margin, the loss would push negatives infinitely far.

**Triplet loss** (Schroff, Kalenichenko, Philbin, "FaceNet", 2015). Anchor \( a \), positive \( p \) (same identity), negative \( n \) (different), margin \( \alpha \), squared distances:

$$
\mathcal{L} = \max\!\Big(0,\; \lVert f(a) - f(p)\rVert^2 - \lVert f(a) - f(n)\rVert^2 + \alpha\Big)
$$

It is relative: it does not care where things are, only that the positive is closer than the negative by \( \alpha \). FaceNet used 128-d L2-normalised embeddings and \( \alpha = 0.2 \).

**Mining.** With \( d_p = \lVert f(a)-f(p)\rVert^2 \) fixed, negatives fall in three zones:

- **Easy**: \( d_n > d_p + \alpha \). Loss 0, no gradient. The vast majority of random triplets.
- **Semi-hard**: \( d_p < d_n < d_p + \alpha \). Positive loss, but the negative is not closer than the positive. FaceNet's choice.
- **Hard**: \( d_n < d_p \). Most informative, but picking the very hardest early on can collapse training (all embeddings to one point) and amplifies label noise.

**Batch-hard** mining (Hermans, Beyer, Leibe, "In Defense of the Triplet Loss for Person Re-Identification", 2017): build batches of \( P \) identities × \( K \) images; for each anchor use its farthest positive and nearest negative in the batch.

**Margin softmax losses.** Train a classifier over training identities, but with normalised features \( x \) and class weights \( W_j \), so the logit is \( s \cos\theta_j \). **ArcFace** (Deng et al., 2019) adds an angular margin \( m \) to the true class:

$$
\mathcal{L} = -\log \frac{e^{s\cos(\theta_y + m)}}{e^{s\cos(\theta_y + m)} + \sum_{j \ne y} e^{s \cos\theta_j}}
$$

\( \theta_y \) is the angle between the feature and its class centre, \( s \) a scale (64) and \( m \) the margin (0.5 rad). At test time the classifier is thrown away and the normalised features are compared by cosine similarity. This avoids triplet mining entirely and scales to millions of identities.

## Worked example

Triplet loss with \( d_p = 0.5 \), \( \alpha = 0.2 \), and six candidate negatives at squared distances 0.30, 0.45, 0.60, 0.68, 0.90, 1.40. Loss per triplet \( = \max(0, 0.5 - d_n + 0.2) \): 0.40, 0.25, 0.10, 0.02, 0, 0.

```diagram
{"type":"array","title":"Negatives by squared distance (d_p = 0.5, α = 0.2)","rows":[{"label":"d(a,n)²","cells":[0.3,0.45,0.6,0.68,0.9,1.4],"bad":[0,1],"hl":[2,3],"dim":[4,5],"marks":{"0":"hard","2":"semi-hard","4":"easy"}},{"label":"loss","cells":[0.4,0.25,0.1,0.02,0,0]}],
 "caption":"Easy negatives contribute nothing; semi-hard ones give a stable signal; hard ones give the biggest but riskiest gradients."}
```

**Contrastive loss** with \( m = 1 \): a similar pair at \( d = 0.4 \) costs \( 0.16 \); a dissimilar pair at \( d = 0.4 \) costs \( (1 - 0.4)^2 = 0.36 \); a dissimilar pair at \( d = 1.3 \) costs 0.

**ArcFace** with \( s = 64, m = 0.5 \): a feature at \( \theta_y = 60^\circ \) has \( \cos 60^\circ = 0.5 \), logit 32. With the margin, \( \cos(1.047 + 0.5) = 0.024 \), logit 1.5. The model must shrink \( \theta_y \) much further to win, which tightens each identity's cluster.

> [!TRY]
> Batch-hard triplet loss and the pairwise contrastive loss in NumPy, on a toy batch of 4 identities × 4 samples.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> P, K, D = 4, 4, 8
> centers = rng.normal(size=(P, D))
> labels = np.repeat(np.arange(P), K)                           # (P*K,)
> emb = centers[labels] + 0.6 * rng.normal(size=(P * K, D))
> emb /= np.linalg.norm(emb, axis=1, keepdims=True)             # unit sphere
>
> def batch_hard_triplet(emb, labels, margin=0.2):
>     d2 = ((emb[:, None, :] - emb[None, :, :]) ** 2).sum(-1)    # (N, N) squared distances
>     same = labels[:, None] == labels[None, :]
>     hardest_pos = np.where(same, d2, -np.inf).max(1)          # farthest same-identity sample
>     hardest_neg = np.where(~same, d2, np.inf).min(1)          # closest other-identity sample
>     return np.maximum(0, hardest_pos - hardest_neg + margin).mean()
>
> def contrastive(d, y, m=1.0):
>     return y * d ** 2 + (1 - y) * np.maximum(0, m - d) ** 2
>
> print("batch-hard triplet loss:", round(batch_hard_triplet(emb, labels), 4))
> print("contrastive:", contrastive(np.array([0.4, 0.4, 1.3]), np.array([1, 0, 0])))   # [0.16 0.36 0.  ]
> d_p, alpha = 0.5, 0.2
> d_n = np.array([0.3, 0.45, 0.6, 0.68, 0.9, 1.4])
> print("triplet losses:", np.maximum(0, d_p - d_n + alpha).round(2))
> s, m, th = 64, 0.5, np.deg2rad(60)
> print("ArcFace logit without/with margin:", round(s * np.cos(th), 2), round(s * np.cos(th + m), 2))
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

class ArcFaceHead(nn.Module):
    def __init__(self, dim, n_ids, s=64.0, m=0.5):
        super().__init__()
        self.W = nn.Parameter(torch.randn(n_ids, dim) * 0.01)
        self.s, self.m = s, m

    def forward(self, x, y):                                # x: (B, dim), y: (B,)
        cos = F.linear(F.normalize(x), F.normalize(self.W)).clamp(-1 + 1e-7, 1 - 1e-7)  # (B, n_ids)
        theta = torch.acos(cos)
        target = torch.cos(theta.gather(1, y[:, None]) + self.m)                         # (B, 1)
        logits = cos.scatter(1, y[:, None], target) * self.s
        return F.cross_entropy(logits, y)

feats = torch.randn(32, 128, requires_grad=True)
ids = torch.randint(0, 1000, (32,))
print(ArcFaceHead(128, 1000)(feats, ids))

triplet = nn.TripletMarginLoss(margin=0.2, p=2)            # note: uses non-squared distances
a, p, n = (F.normalize(torch.randn(16, 128)) for _ in range(3))
print(triplet(a, p, n))
```

> [!PITFALL]
> Evaluate retrieval models with retrieval metrics (Recall@K, mAP@R, verification TAR at fixed FAR), not training-class accuracy. And beware inflated papers: "A Metric Learning Reality Check" (Musgrave, Belongie, Lim, 2020) found that with fair, equal tuning, most post-2006 losses barely beat contrastive and triplet baselines.

> [!PITFALL]
> Unnormalised embeddings let the model cheat: it can satisfy margins by scaling all vectors up instead of arranging them better. L2-normalise and use cosine similarity, or fix the scale explicitly as ArcFace does.

> [!DEEP] The geometry behind metric learning
> **Alignment and uniformity.** Wang and Isola ("Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere", 2020) decompose good contrastive embeddings into two properties: **alignment** (positives map close together, \( \mathbb{E}\lVert f(x) - f(x^+)\rVert^2 \) small) and **uniformity** (embeddings spread evenly over the sphere, measured by \( \log \mathbb{E}\, e^{-t\lVert f(x)-f(y)\rVert^2} \)). Pulling positives gives alignment; pushing negatives gives uniformity and prevents collapse to a point.
>
> **Why the sphere?** On the unit sphere, \( \lVert u - v \rVert^2 = 2 - 2\cos(u, v) \), so Euclidean and cosine distance agree, magnitudes cannot be gamed, and dot products are bounded, which keeps softmax temperatures meaningful.
>
> **From pairs to N-pairs to InfoNCE.** Triplet loss uses one negative per anchor. N-pair loss (Sohn, 2016) uses many at once with a softmax; InfoNCE (van den Oord et al., 2018) is the same softmax form with a temperature. Its gradient automatically weights each negative by how similar it currently is, a soft version of hard-negative mining. This is the bridge to SimCLR, MoCo and CLIP.
>
> **Proxy and classification losses.** Proxy-NCA and margin-softmax variants (SphereFace, CosFace, ArcFace) replace sampled negatives with learned class proxies, turning \( O(N^3) \) triplet sampling into \( O(N \cdot C) \) classification. They dominate when identity labels exist; pairwise/contrastive losses dominate when only pair relations exist (or none, in self-supervised learning).
>
> **Serving.** Retrieval systems store embeddings in an approximate nearest-neighbour index (FAISS, ScaNN, HNSW). Embedding dimension, normalisation and quantisation (product quantisation) are deployment decisions as important as the loss.

> [!REMEMBER]
> - Contrastive: \( y d^2 + (1-y)\max(0, m-d)^2 \); triplet: \( \max(0, d_p - d_n + \alpha) \).
> - Mining decides everything: easy negatives give zero gradient; semi-hard is stable; batch-hard is a strong default.
> - Normalise embeddings; margin-softmax (ArcFace) is the modern default when identity labels exist.

### Check yourself
- Why can't a standard classifier do face verification of new people? :: Its softmax covers only training identities; open-set problems need an embedding where distance decides identity.
- What does the margin in contrastive loss prevent? :: Pushing dissimilar pairs apart without bound; once they are m apart they stop contributing.
- Define a semi-hard negative. :: A negative farther than the positive but within the margin: d_p < d_n < d_p + α.
- Why are random triplets inefficient? :: Most are easy (loss 0), so they contribute no gradient.
- How does ArcFace modify the softmax? :: Normalised features and weights give logits s·cos θ, and an additive angle m is applied to the true class: s·cos(θ_y + m).

### Flashcards
- Metric learning goal :: Embedding where distance reflects semantic dissimilarity, enabling open-set recognition and retrieval.
- Contrastive loss (2006) :: y·d² + (1−y)·max(0, m − d)².
- Triplet loss (FaceNet 2015) :: max(0, ‖f(a)−f(p)‖² − ‖f(a)−f(n)‖² + α), α = 0.2, 128-d unit embeddings.
- Hard / semi-hard / easy negatives :: d_n < d_p / d_p < d_n < d_p + α / d_n > d_p + α.
- Batch-hard mining :: P identities × K images per batch; per anchor use the farthest positive and nearest negative.
- ArcFace :: Softmax with logits s·cos θ and additive angular margin on the target class; s = 64, m = 0.5.
- Alignment and uniformity :: Positives close together, embeddings spread over the hypersphere; the two goals of contrastive learning.
