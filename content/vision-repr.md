# Vision and representation learning: map of the track
<!-- mins: 10 | tags: vision, representation, overview, map -->

> [!TLDR]
> Computer vision turns millions of raw pixel values into a compact vector (a **representation**) that a small head can read off: a class, a box, a mask, a caption match. This track covers the backbones that compute representations (CNNs, ViTs), the heads that use them (detection, segmentation), the training signals that shape them (labels, metric losses, self-supervision, language), how to evaluate them, and the same ideas applied to graphs, audio, video and 3D.

> [!DEF] Representation
> A vector of numbers (features) that a model computes from raw input, chosen or learned so that inputs with similar meaning land close together and the facts you care about are easy to read off, often with a single linear layer.
> *Example:* a ResNet-50 turns a 150,528-number image into a 2048-number vector where two photos of dogs are near each other.

> [!DEF] Backbone
> The large, reusable part of a vision model that converts the input image into features (a vector or a grid of feature vectors); it holds most of the parameters and compute and is shared across tasks.
> *Example:* ResNet-50 or ViT-B used as the feature extractor under a classifier or a detector.

> [!DEF] Head
> A small, task-specific network placed on top of a backbone that turns its features into the final output, such as class scores, box coordinates or a per-pixel mask.
> *Example:* one linear layer plus softmax mapping a 2048-dim feature to 1000 ImageNet class probabilities.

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

> [!DEF] Invariance
> A property of a feature function: applying some transformation to the input (for example a small crop or a colour change) leaves the output (almost) unchanged.
> *Example:* a "dog" classifier whose score stays the same when the photo is brightened.

> [!DEF] Equivariance
> A property of a feature function: transforming the input causes a matching, predictable transformation of the output, rather than no change.
> *Example:* shift an image 5 pixels right and a convolution's feature map also shifts 5 positions right.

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

> [!DEF] Inductive bias
> An assumption built into a model's architecture or training (not learned from the data) that makes some solutions easier to find than others, so the model needs less data when the assumption is true.
> *Example:* convolution assumes nearby pixels matter together and that the same pattern detector is useful at every position.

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

> [!DEF] Convolutional neural network (CNN)
> A neural network built mainly from convolution layers, which slide small learned filters across the image, so the same weights are reused at every position and each output depends only on a local neighbourhood.
> *Example:* ResNet-50, which stacks about 50 such layers to map an image to a 2048-number feature vector.

> [!DEF] Convolution layer
> A layer that slides a small grid of learned weights (the kernel, e.g. 3×3) over the input; at each position it multiplies the kernel with the patch under it across all input channels and sums, producing one output number per output channel. Stride is the step between positions; padding adds a border of zeros so edges can be covered.
> *Example:* a 3×3, stride-1, padding-1 convolution keeps a 56×56 feature map at 56×56.

> [!DEF] Residual connection (skip connection)
> A shortcut that adds a block's input directly to its output, \( y = x + F(x) \), so the layers inside the block only have to learn a correction \( F(x) \) to their input rather than a whole new mapping.
> *Example:* every block in ResNet-50; if \( F \) outputs zeros, the block simply passes its input through.

> [!DEF] Bottleneck block
> A residual block that first shrinks the number of channels with a 1×1 convolution, does the expensive 3×3 convolution on the reduced channels, then expands back with another 1×1 convolution, cutting parameters and compute.
> *Example:* ResNet-50's 256 → 64 → 64 → 256 block uses about 70k weights instead of about 1.2M.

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

> [!DEF] ImageNet
> A labelled image dataset; the standard "ImageNet-1k" version used in the ILSVRC competition (2010–2017) has about 1.28 million training images and 50,000 validation images across 1000 classes, and was the main benchmark for vision backbones.
> *Example:* "top-1 accuracy 76.1%" means the model's single best guess was right on 76.1% of the validation images.

**AlexNet** (Krizhevsky, Sutskever, Hinton, "ImageNet Classification with Deep Convolutional Neural Networks", 2012): 8 layers, ~60M parameters, ReLU instead of tanh (several times faster training), dropout, data augmentation, trained on two GPUs. Top-5 error 15.3% vs 26.2% for the runner-up.

> [!DEF] Receptive field
> The region of the input image that can influence one particular unit (one number) in a feature map; it grows as layers are stacked and with each stride.
> *Example:* after two stacked 3×3 stride-1 convolutions, each output number depends on a 5×5 patch of the input.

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

> [!DEF] Depthwise convolution
> A convolution in which each input channel is filtered by its own single kernel, with no mixing between channels; channel mixing is left to a separate 1×1 convolution. This cuts the cost of a \( k \times k \) layer by roughly a factor of the channel count.
> *Example:* a 3×3 depthwise layer on 256 channels has \( 9 \cdot 256 = 2{,}304 \) weights instead of \( 9 \cdot 256 \cdot 256 \approx 590{,}000 \).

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

> [!DEF] Data augmentation
> A training technique that creates new training examples by applying label-preserving random changes (crops, flips, colour shifts) to existing ones, so the model sees more variety and learns to ignore those changes.
> *Example:* each epoch, the same dog photo is randomly cropped, flipped and brightened differently.

> [!DEF] Label smoothing
> A regulariser that replaces the hard one-hot target with a softened one: the true class gets \( 1-\varepsilon+\varepsilon/K \) and every class gets at least \( \varepsilon/K \), where \( K \) is the number of classes, so the model is never pushed to be 100% confident.
> *Example:* with 10 classes and \( \varepsilon = 0.1 \), the target is 0.91 for the true class and 0.01 for each other class.

> [!DEF] Mixup
> A regulariser that trains on weighted blends of two random training images, with the labels blended by the same weight \( \lambda \).
> *Example:* 0.7 × a cat photo + 0.3 × a dog photo, with target "70% cat, 30% dog".

> [!DEF] CutMix
> A regulariser that pastes a random rectangle cut from one training image onto another and sets the label to the two classes weighted by the area each image occupies.
> *Example:* a dog photo with a cat patch covering 25% of it gets target "75% dog, 25% cat".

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

> [!DEF] Learning-rate warmup
> A learning-rate schedule phase in which the step size starts near zero and rises (usually linearly) to its maximum over the first few epochs or steps, avoiding unstable large updates while the weights and optimiser statistics are still random.
> *Example:* the learning rate climbs from 0 to its peak over 5 epochs, then follows cosine decay.

> [!DEF] Stochastic depth
> A regulariser for residual networks that, during training only, randomly skips whole residual blocks (keeping just the shortcut) for each example, with a drop probability that usually grows with depth; at test time all blocks are used.
> *Example:* with drop rate 0.1, a given block's \( F(x) \) is skipped for about 1 in 10 training examples.

> [!DEF] Exponential moving average of weights (EMA)
> A second copy of the model's weights that is updated after each step as a running average, \( \bar{\theta} \leftarrow m\bar{\theta} + (1-m)\theta \) with \( m \) close to 1, so it smooths out training noise; the averaged copy is used for evaluation.
> *Example:* with \( m = 0.9999 \), each new step contributes only 0.01% to the averaged weights.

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

> [!DEF] Object detection
> A vision task whose output is a variable-length list of objects, each given as a bounding box (an axis-aligned rectangle around the object), a class label and a confidence score.
> *Example:* for a street photo, [(car, box (40, 80, 210, 190), 0.97), (person, box (300, 60, 340, 200), 0.88)].

> [!DEF] Intersection over union (IoU)
> A score from 0 to 1 for how well two regions (usually boxes) overlap: the area they share divided by the total area they cover together. Also called the Jaccard index.
> *Example:* two 4×4 boxes offset by 1 pixel horizontally share 12 of 20 covered units, so IoU = 0.6.

> [!DEF] Non-maximum suppression (NMS)
> A greedy post-processing step that removes duplicate detections: repeatedly keep the highest-scoring remaining box and discard every other box of the same class whose IoU with it exceeds a threshold.
> *Example:* three boxes on one dog with scores 0.95, 0.90, 0.70 and mutual IoU 0.8 collapse to the single 0.95 box.

> [!DEF] Mean average precision (mAP)
> The standard detection accuracy metric: for each class, rank all detections by score and compute average precision (AP), the area under the precision–recall curve; then average AP over classes (and, in COCO, over several IoU thresholds).
> *Example:* "COCO AP 53" means mAP averaged over 80 classes and IoU thresholds 0.50 to 0.95 is 0.53.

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

> [!DEF] Precision
> Of everything a model flagged as positive, the fraction that really is positive: true positives ÷ (true positives + false positives).
> *Example:* 8 of 10 predicted boxes match a real object, so precision = 0.8.

> [!DEF] Recall
> Of all the real positives, the fraction the model found: true positives ÷ number of ground-truth positives.
> *Example:* the image has 16 real objects and 8 are matched, so recall = 0.5.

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

> [!DEF] Two-stage detector
> An object detector that works in two passes: the first proposes a few hundred regions likely to contain some object, and the second classifies each proposed region and refines its box.
> *Example:* Faster R-CNN.

> [!DEF] Region proposal
> A candidate box that a cheap, class-agnostic method marks as "probably contains an object", to be checked later by a more accurate classifier.
> *Example:* selective search, a hand-designed algorithm that merges similar-coloured segments, yields about 2000 proposals per image.

> [!DEF] Anchor box
> A fixed reference box of preset size and aspect ratio placed at regular positions over the image; the detector predicts, for each anchor, whether it covers an object and how to shift and stretch it to fit that object.
> *Example:* Faster R-CNN places 9 anchors (3 sizes × 3 shapes) at every location of a stride-16 feature map.

> [!DEF] Region Proposal Network (RPN)
> A small convolutional head that slides over the backbone's feature map and, for every anchor, outputs an objectness score (object vs background) and 4 box offsets; the top-scoring adjusted anchors become proposals.
> *Example:* in Faster R-CNN it turns about 20,000 anchors into about 300 proposals using the same features as the classifier.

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

> [!DEF] RoI pooling
> An operation that turns the feature-map region under one proposal box (a region of interest, RoI) of any size into a fixed-size grid, e.g. 7×7, by splitting it into equal bins and max-pooling each, rounding box edges and bin edges to whole feature cells.
> *Example:* a 160×120-pixel proposal on a stride-16 map covers 10×7.5 cells and becomes a 7×7×256 tensor.

> [!DEF] RoIAlign
> A version of RoI pooling that never rounds: it reads features at exact fractional positions inside each bin using bilinear interpolation (a weighted mix of the 4 nearest cells) and averages them, so the pooled features line up with the true box.
> *Example:* a box edge at feature coordinate 2.31 is sampled at 2.31, not rounded to 2.

**RoI pooling vs RoIAlign.** Each proposal must become a fixed 7×7 feature grid. RoI pooling (Fast R-CNN) rounds the proposal to the feature-map grid, then rounds again when splitting into bins. At stride 16, a rounding of half a cell is 8 pixels in the image. **RoIAlign** (Mask R-CNN, He et al., 2017) never rounds: it samples features at exact fractional locations by bilinear interpolation and averages a few sample points per bin. It improved mask AP substantially and is now the default.

> [!DEF] Feature pyramid network (FPN)
> A module placed between the backbone and the detection heads that takes the backbone's feature maps at several resolutions and adds a top-down path, upsampling coarse, semantically strong maps and adding them to finer ones, so every resolution has strong features for detecting objects of its size.
> *Example:* ResNet-50 + FPN outputs maps at strides 4, 8, 16, 32 (and 64), each with 256 channels.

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

> [!DEF] One-stage detector
> An object detector that predicts class scores and box coordinates directly at every location of a dense grid in a single forward pass, with no separate region-proposal step.
> *Example:* YOLO, SSD and RetinaNet.

> [!DEF] Focal loss
> A modified cross-entropy loss that multiplies each example's loss by \( (1-p_t)^\gamma \), where \( p_t \) is the predicted probability of the correct answer, so examples the model already gets right contribute almost nothing and training focuses on hard ones.
> *Example:* with \( \gamma = 2 \), an example predicted correctly at \( p_t = 0.9 \) keeps only 1% of its cross-entropy loss.

> [!DEF] Anchor-free detector
> A detector that predicts boxes directly from points on the feature map (for example, the distances from a point to the four box sides, or an object's centre as a peak in a heatmap) instead of adjusting preset anchor boxes.
> *Example:* FCOS predicts (left, top, right, bottom) distances at each location inside an object.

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

> [!DEF] Hard negative mining
> A training technique for imbalanced problems that keeps only the negatives (background examples) the model currently gets most wrong, i.e. those with the highest loss, and discards the rest, so easy background does not dominate training.
> *Example:* SSD keeps the worst-scored negatives up to 3 per positive.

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

> [!DEF] Label assignment
> The rule a detector uses during training to decide which of its many predictions are responsible for (matched to) each ground-truth object and so count as positives; all others are trained as background.
> *Example:* Faster R-CNN's rule "anchor IoU > 0.7 means positive"; modern YOLOs instead pick the predictions with the best mix of class score and IoU.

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

> [!DEF] Detection transformer (DETR)
> An object detector that uses a transformer to output a fixed-size set of predictions directly, each either an object (class and box) or "no object", trained with one-to-one matching so it needs no anchors and no NMS.
> *Example:* DETR with a ResNet-50 backbone and 100 object queries reaches 42 AP on COCO.

> [!DEF] Set prediction
> A learning problem in which the output is an unordered collection of items of variable size, so the loss must give the same value however the predictions are ordered.
> *Example:* detecting {cat, dog} must score the same whether the model lists the cat first or the dog first.

> [!DEF] Object query
> A learned vector fed into a DETR-style decoder as one "slot"; through attention it gathers information from the image and is finally decoded into at most one detection (or "no object").
> *Example:* DETR uses 100 object queries, so it can report at most 100 objects per image.

> [!DEF] Hungarian matching
> Finding the one-to-one pairing between two sets (here predictions and ground-truth objects) that has the lowest total cost, solved exactly in \( O(N^3) \) time by the Hungarian algorithm.
> *Example:* with costs cat–q1 0.1, cat–q2 0.3, dog–q1 0.2, dog–q3 0.5, the best pairing is cat→q2, dog→q1 (total 0.5), not the greedy cat→q1, dog→q3 (total 0.6).

## The problem

Classic detectors are full of hand-designed parts: anchor sizes, IoU thresholds for positives, NMS thresholds. Each is a hyperparameter that encodes a guess about the data. They exist because the model predicts many overlapping candidates and we must decide afterwards which ones count.

If the model could output exactly one prediction per object, all of that machinery would disappear. That is a set prediction problem: the output is an unordered set, so the loss must not depend on the order of predictions.

## The intuition

> [!DEF] Cross-attention
> An attention layer in which one set of vectors (the queries) looks up information in a different set (the keys and values): each query takes a weighted average of the other set's values, weighted by how well it matches each key.
> *Example:* in DETR, each object query cross-attends to the image feature tokens to find "its" object.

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

> [!DEF] Generalised IoU (GIoU)
> A box-overlap score from −1 to 1 equal to IoU minus the fraction of the smallest enclosing box that neither box covers, so even non-overlapping boxes get a score that improves as they move closer.
> *Example:* two 2×2 boxes 1 unit apart have IoU 0 but GIoU −0.2; 4 units apart, GIoU −0.5.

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

> [!DEF] Deformable attention
> A sparse attention layer in which each query reads features at only a few (e.g. 4) sampling points near a reference location, with learned offsets and weights, instead of attending to every position of the feature map.
> *Example:* Deformable DETR's queries each sample 4 points per head on each of 4 feature levels.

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

> [!DEF] Semantic segmentation
> A vision task that assigns a class label to every pixel of an image, without distinguishing separate objects of the same class.
> *Example:* every pixel of a street photo labelled road, car, person or sky; two touching people form one "person" region.

> [!DEF] Instance segmentation
> A vision task that outputs a separate pixel mask, with a class, for each individual countable object.
> *Example:* two touching people get two different masks, "person 1" and "person 2".

> [!DEF] Panoptic segmentation
> A vision task that gives every pixel both a class and, for countable objects ("things" such as cars), an instance id, while amorphous regions ("stuff" such as sky or road) get a class only; it combines semantic and instance segmentation.
> *Example:* sky = stuff, road = stuff, car #1, car #2, person #1, with no pixel left unlabelled.

> [!DEF] Segment Anything Model (SAM)
> Meta's promptable segmentation model: a heavy image encoder runs once per image, then a small decoder turns each prompt (a click, a box or a rough mask) into an object mask in milliseconds, for objects of any kind.
> *Example:* click on a dog's ear and SAM returns three candidate masks: the ear, the head and the whole dog.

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

> [!DEF] Transposed convolution
> A learnable upsampling layer that does the reverse bookkeeping of a strided convolution: each input value scatters a copy of the kernel, scaled by that value, into a larger output grid, and overlapping copies are summed. Sometimes loosely called "deconvolution".
> *Example:* kernel 2, stride 2 turns a 7×7 map into 14×14.

**FCN** (Long, Shelhamer, Darrell, "Fully Convolutional Networks for Semantic Segmentation", 2015) replaced a classifier's fully connected layers with 1×1 convolutions so it outputs a coarse class map for any input size, then upsampled with learned **transposed convolutions** and fused skips from earlier layers (FCN-8s). A transposed conv with input size \( n \), kernel \( k \), stride \( s \), padding \( p \) outputs

$$
n_{\text{out}} = (n - 1)\,s - 2p + k
$$

**U-Net** (Ronneberger, Fischer, Brox, 2015) made the decoder symmetric to the encoder and **concatenated** encoder features at each scale. Designed for biomedical images with only ~30 training images (plus heavy elastic augmentation), it is still the default for medical segmentation and was the standard denoiser backbone of diffusion models (newer large ones mostly use transformers).

> [!DEF] Dilated convolution (atrous convolution)
> A convolution whose kernel taps are spaced \( r \) pixels apart (the dilation rate) instead of being adjacent, so it sees a wider area with the same number of weights and without reducing resolution.
> *Example:* a 3×3 kernel with dilation 2 covers a 5×5 area using only 9 weights.

**DeepLab** (Chen et al., 2015–2018) kept resolution high with **atrous (dilated) convolution**: a 3×3 kernel with dilation \( r \) samples pixels \( r \) apart, covering a \( (2r+1)^2 \) area with 9 weights. ASPP runs several dilation rates in parallel for multi-scale context.

> [!DEF] Dice loss
> A segmentation loss equal to 1 minus the Dice coefficient, which is twice the overlap between the predicted and true masks divided by their total size; because it ignores correctly predicted background, it works well when the foreground is tiny.
> *Example:* prediction 50 px, truth 40 px, overlap 30 px: Dice = 60/90 = 0.667, loss = 0.333.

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

> [!DEF] Vision Transformer (ViT)
> An image model that splits the picture into fixed-size square patches, turns each patch into a vector (a token), and processes the sequence of tokens with a standard Transformer encoder, the same architecture used for text.
> *Example:* ViT-B/16 turns a 224×224 image into 196 tokens of 16×16 pixels each.

> [!DEF] Patch embedding
> The first layer of a ViT: it flattens each \( P \times P \) image patch and multiplies it by one shared learned matrix to produce a \( D \)-dimensional token; equivalently, a convolution with kernel size and stride both equal to \( P \).
> *Example:* a 16×16×3 patch (768 numbers) becomes a 768-dimensional token in ViT-B.

> [!DEF] Position embedding
> A learned or fixed vector added to each token to tell the Transformer where that token came from, since attention by itself ignores order and location.
> *Example:* ViT-B learns 197 vectors of size 768, one per patch position plus one for the class token.

> [!DEF] Swin Transformer
> A hierarchical vision transformer that computes attention only within small non-overlapping windows of tokens, shifts the window grid in alternate layers so information crosses window borders, and merges neighbouring patches between stages to build a CNN-like multi-resolution pyramid.
> *Example:* Swin-T outputs feature maps at strides 4, 8, 16 and 32 that plug straight into FPN or Mask R-CNN.

## The problem

> [!DEF] Self-attention
> A layer in which every token in a sequence computes a weighted average of all tokens in the same sequence, with weights given by how well its query vector matches each token's key vector; cost grows with the square of the number of tokens.
> *Example:* in a ViT, a patch on a dog's ear can draw information directly from a patch on its tail in one layer.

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

> [!DEF] Class token ([CLS] token)
> An extra learned token prepended to the patch tokens; it carries no image content of its own but gathers information from all patches through attention, and its final vector is used as the whole-image representation.
> *Example:* ViT-B feeds its final 768-dim [CLS] vector to a linear classifier over 1000 classes.

**Patch embedding.** An image \( x \in \mathbb{R}^{H \times W \times C} \) is reshaped into \( N = HW/P^2 \) patches of size \( P \times P \times C \), each flattened and projected by \( E \in \mathbb{R}^{(P^2 C) \times D} \):

$$
z_0 = \big[\,x_{\text{cls}};\; x_p^1 E;\; x_p^2 E;\; \dots;\; x_p^N E\,\big] + E_{\text{pos}}, \qquad E_{\text{pos}} \in \mathbb{R}^{(N+1)\times D}
$$

\( x_p^i \) is the \( i \)-th flattened patch, \( x_{\text{cls}} \) a learned class token, \( D \) the model width, \( E_{\text{pos}} \) learned position embeddings. In practice the patch embedding is a `Conv2d` with kernel = stride = \( P \).

**Encoder.** \( L \) pre-norm blocks: \( z' = z + \text{MSA}(\text{LN}(z)) \), \( z = z' + \text{MLP}(\text{LN}(z')) \) with a GELU MLP of width \( 4D \). The output at the class token position, after a final LayerNorm, feeds the classifier. (Global average pooling over patch tokens works equally well with the right learning rate.)

**Sizes.** ViT-B/16: \( L = 12, D = 768 \), 12 heads, 86M params. ViT-L/16: 24 layers, \( D = 1024 \), 307M. ViT-H/14: 32 layers, \( D = 1280 \), 632M. "/16" is the patch size; smaller patches mean more tokens and more compute.

**Data hunger.** Trained on ImageNet-1k alone, ViT-B underperformed comparable ResNets. Pretrained on ImageNet-21k (14M images) it matched them, and on JFT-300M it beat them (ViT-H/14 reached 88.6% on ImageNet). The paper's conclusion: "large scale training trumps inductive bias".

> [!DEF] Knowledge distillation
> A training method in which a smaller or different "student" model learns to reproduce the outputs (soft probabilities, hard predictions or features) of a trained "teacher" model, in addition to or instead of the true labels.
> *Example:* DeiT's student ViT is trained to also match the class predictions of a RegNetY CNN teacher.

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

> [!DEF] Metric learning
> A family of training methods that teach an encoder to map inputs to vectors so that the distance between two vectors reflects how different the inputs are: same identity or category close, different far.
> *Example:* a face model where two photos of the same person are 0.3 apart and photos of different people are more than 1.0 apart.

> [!DEF] Embedding
> A fixed-length vector that a trained encoder produces for one input, designed so that comparing vectors (by distance or cosine similarity) compares the inputs' meaning.
> *Example:* FaceNet maps each face photo to a 128-number embedding on the unit sphere.

> [!DEF] Contrastive loss
> A pairwise loss for metric learning: for a pair labelled "similar" it penalises their distance, and for a pair labelled "dissimilar" it penalises them only if they are closer than a set margin.
> *Example:* with margin 1, a dissimilar pair at distance 0.4 costs \( (1-0.4)^2 = 0.36 \); at distance 1.3 it costs 0.

> [!DEF] Triplet loss
> A metric-learning loss over (anchor, positive, negative) triples: it is zero when the anchor is closer to the positive (same identity) than to the negative (different identity) by at least a margin, and grows linearly as that ordering is violated.
> *Example:* with squared distances \( d_p = 0.5 \), \( d_n = 0.6 \) and margin 0.2, the loss is \( 0.5 - 0.6 + 0.2 = 0.1 \).

## The problem

> [!DEF] Open-set recognition
> A recognition setting in which test inputs can belong to classes or identities never seen in training, so the model cannot just pick from a fixed list of classes.
> *Example:* a phone's face unlock must recognise its new owner, who was not in the training data.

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

> [!DEF] ArcFace
> A margin-based softmax loss for face recognition: features and class weight vectors are normalised so each logit depends only on the angle between them, and a fixed angle \( m \) is added to the true class's angle, forcing each identity's features into a tighter cluster.
> *Example:* a feature 60° from its class centre is scored as if it were 60° + 0.5 rad ≈ 89° away during training.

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

# Self-supervised learning: SimCLR, MoCo, BYOL, DINO, MAE, BEiT
<!-- mins: 22 | tags: self-supervised, simclr, moco, byol, dino, mae, beit, contrastive -->

> [!TLDR]
> Self-supervised learning (SSL) invents a training signal from unlabelled images. Three families dominate: **contrastive** methods (SimCLR, MoCo) pull two augmented views of one image together and push other images away; **self-distillation** methods (BYOL, DINO) make a student match a slowly-moving teacher with no negatives at all; **masked image modelling** (BEiT, MAE) hides most patches and predicts them. The central danger is **collapse** (every image mapped to the same vector), and each method is best understood by how it avoids it.

> [!DEF] Self-supervised learning (SSL)
> A way of training on unlabelled data by creating the training targets from the data itself, for example by asking two altered copies of one image to produce matching features or by hiding part of an image and predicting it.
> *Example:* MAE learns ImageNet features without reading any of ImageNet's labels.

> [!DEF] Contrastive learning
> A self-supervised (or weakly supervised) method that trains an encoder to give high similarity to "positive" pairs (two views of the same image) and low similarity to "negative" pairs (views of different images).
> *Example:* SimCLR treats two random crops of the same photo as positives and every other photo in the batch as negatives.

> [!DEF] Self-distillation
> A self-supervised method in which a student network learns to match the outputs of a teacher network that is not trained directly but is a slowly updated average (EMA) of the student itself, with no negative pairs.
> *Example:* in DINO, the student sees a small crop and must output the same distribution the teacher gives for a large crop of the same image.

> [!DEF] Masked image modelling (MIM)
> A self-supervised method that hides a large fraction of an image's patches and trains the network to predict what was hidden (pixels, discrete tokens or features) from the visible rest.
> *Example:* MAE hides 75% of the 196 patches and reconstructs their pixels.

## The problem

ImageNet has 1.28 million labelled images; the web has billions of unlabelled ones. A label is also a thin signal: one of 1000 classes is about \( \log_2 1000 \approx 10 \) bits per image, while the image itself contains vastly more structure.

> [!DEF] Pretext task
> An artificial task with labels generated automatically from unlabelled data, solved not for its own sake but because solving it forces a network to learn useful features.
> *Example:* rotate each image by 0°, 90°, 180° or 270° and train the network to predict which rotation was applied.

Early "pretext tasks" tried to harvest that structure: predict the relative position of two patches (Doersch et al., 2015), solve a jigsaw (Noroozi and Favaro, 2016), colourise a grey image (Zhang et al., 2016), predict which rotation was applied (Gidaris et al., 2018). They helped, but features specialised to the puzzle. The breakthrough came from a more general idea: **the representation should not change when the nuisance changes**.

## The intuition

```diagram
{"type":"flow","title":"The two-view recipe (SimCLR shown)","nodes":[
 {"id":"x","label":"Image x","kind":"tensor","col":0,"row":1},
 {"id":"v1","label":"View 1","sub":"crop + colour jitter","col":1,"row":0},
 {"id":"v2","label":"View 2","sub":"different crop + jitter","col":1,"row":2},
 {"id":"f","label":"Encoder f + projector g","sub":"shared weights","col":2,"row":1,"hl":true},
 {"id":"l","label":"Loss","sub":"agree with partner, differ from others","col":2,"row":2.2}],
 "edges":[{"from":"x","to":"v1","label":"t ~ T"},{"from":"x","to":"v2","label":"t' ~ T"},{"from":"v1","to":"f"},{"from":"v2","to":"f"},{"from":"f","to":"l","label":"z1, z2"}],
 "caption":"Augmentations define what the model must ignore; the loss defines how agreement is rewarded and collapse is prevented."}
```

> [!DEF] Representation collapse
> A failure mode of self-supervised training in which the encoder outputs the same (or nearly the same, low-variety) vector for every input; it trivially satisfies "two views should agree" but carries no information.
> *Example:* an encoder that maps every image to [1, 0, 0, …] gets perfect agreement between views and is useless.

> [!ANALOGY]
> Show someone two very different photos of the same friend (cropped, in different lighting) and ask "same person?". To answer reliably they must learn faces, not lighting. If you only ever said "yes", they could cheat by answering "yes" to everything; that cheat is collapse, and the negatives (other people) or a clever training trick is what stops it.

```diagram
{"type":"compare","title":"Three families of SSL","cols":[
 {"title":"Contrastive","points":["SimCLR (2020), MoCo (2019)","Positive = two views of one image","Negatives = other images","Collapse prevented by negatives"],"verdict":"Needs many negatives"},
 {"title":"Self-distillation","points":["BYOL (2020), DINO (2021)","Student predicts an EMA teacher","No negatives at all","Collapse prevented by asymmetry"],"verdict":"Best frozen features","hl":true},
 {"title":"Masked modelling","points":["BEiT (2021), MAE (2021)","Hide patches, predict them","One view, no augmentation zoo","Collapse impossible: target is the data"],"verdict":"Best after fine-tuning"}]}
```

## How it works

> [!DEF] InfoNCE loss
> A contrastive loss that, for each anchor, applies softmax cross-entropy over its similarities (divided by a temperature) to one positive and many negatives, treating "which candidate is my positive?" as a classification problem.
> *Example:* with similarities 0.9 (positive), 0.2 and −0.3 and temperature 0.5, the loss is \( -\ln 0.748 = 0.29 \).

**SimCLR** (Chen, Kornblith, Norouzi, Hinton, "A Simple Framework for Contrastive Learning of Visual Representations", 2020). A batch of \( N \) images gives \( 2N \) views. For view \( i \) with partner \( j \), the NT-Xent (normalised temperature-scaled cross-entropy) loss is:

$$
\ell_{i} = -\log \frac{\exp(\operatorname{sim}(z_i, z_j)/\tau)}{\sum_{k \ne i} \exp(\operatorname{sim}(z_i, z_k)/\tau)}
$$

\( z = g(f(x)) \) is the projected embedding, \( \operatorname{sim} \) is cosine similarity, \( \tau \) is a temperature, and the sum runs over all \( 2N - 1 \) other views (1 positive, \( 2N-2 \) negatives). It is a softmax classifier whose "correct class" is the partner view. Findings: the crop + colour-jitter combination matters most; a non-linear projection head \( g \) helps, and you discard it after training (features before \( g \) transfer better); big batches (4096) help because they bring more negatives.

**MoCo** (He et al., "Momentum Contrast for Unsupervised Visual Representation Learning", 2019). Big batches are expensive, so MoCo keeps a **queue** of 65,536 negative keys from recent batches. The keys come from a **momentum encoder** whose weights trail the query encoder:

$$
\theta_k \leftarrow m\,\theta_k + (1 - m)\,\theta_q, \qquad m = 0.999
$$

\( \theta_q \) are the trained (query) weights and \( \theta_k \) the key-encoder weights. The slow update keeps old keys in the queue consistent with new ones. MoCo v2 added SimCLR's projector and augmentations; MoCo v3 (2021) moved to ViTs.

**BYOL** (Grill et al., "Bootstrap Your Own Latent", 2020) dropped negatives. An online network (encoder, projector, **predictor** \( q \)) predicts the target network's projection of the other view; the target is an EMA of the online weights and receives no gradient:

$$
\mathcal{L} = \big\lVert \bar{q}(z_1) - \operatorname{sg}(\bar{z}'_2) \big\rVert_2^2 = 2 - 2\cos\big(q(z_1),\, z'_2\big)
$$

The bar denotes L2 normalisation and \( \operatorname{sg} \) is stop-gradient. The loss is symmetrised by swapping views. Why it does not collapse surprised everyone (see Deep).

**DINO** (Caron et al., "Emerging Properties in Self-Supervised Vision Transformers", 2021) is self-distillation with a classification-style output. Student and EMA teacher each output a \( K \)-dimensional softmax (\( K = 65{,}536 \)); the student is trained by cross-entropy to match the teacher:

$$
\mathcal{L} = -\sum_{k} P_t(x_1)_k \log P_s(x_2)_k, \qquad P_t = \operatorname{softmax}\big((g_t(x) - c)/\tau_t\big)
$$

\( c \) is a running mean of teacher outputs (**centering**: stops one dimension from dominating) and \( \tau_t \approx 0.04 \) is a low teacher temperature (**sharpening**: stops the uniform distribution). The two collapse modes cancel each other. DINO also uses **multi-crop**: 2 global 224-pixel views for the teacher, several 96-pixel local views for the student, which teaches local-to-global correspondence. Its ViT attention maps segment objects without ever seeing a mask.

**Masked image modelling.** **BEiT** (Bao et al., 2021) tokenises the image into discrete visual tokens with a pretrained dVAE, masks about 40% of patches in blocks, and predicts the token ids (BERT for images). **MAE** (He et al., "Masked Autoencoders Are Scalable Vision Learners", 2021) predicts raw pixels instead:

$$
\mathcal{L} = \frac{1}{|M|} \sum_{p \in M} \big\lVert \hat{x}_p - x_p \big\rVert_2^2
$$

\( M \) is the set of masked patches and \( x_p \) the (per-patch normalised) pixels of patch \( p \). MAE masks 75% at random, runs the **encoder on visible patches only**, and a small decoder fills in mask tokens. The encoder thus processes a quarter of the tokens, making pre-training about 3× faster or more.

```diagram
{"type":"array","title":"MAE on 8 patches (mask ratio 75%)","rows":[{"label":"patches","cells":["p0","p1","p2","p3","p4","p5","p6","p7"]}],
 "steps":[
  {"note":"Split the image into patches (196 for a 224-pixel ViT-B/16; 8 here)."},
  {"rows":[{"label":"patches","cells":["p0","p1","p2","p3","p4","p5","p6","p7"],"dim":[0,1,3,4,6,7],"hl":[2,5]}],"note":"Shuffle with random noise and keep 25%: only p2 and p5 survive."},
  {"rows":[{"label":"encoder in","cells":["p2","p5"],"hl":[0,1],"indices":false}],"note":"The large encoder sees just the 2 visible patches: 4x fewer tokens, quadratically cheaper attention."},
  {"rows":[{"label":"decoder in","cells":["M","M","e2","M","M","e5","M","M"],"hl":[2,5]}],"note":"Unshuffle and insert a shared learned mask token M at every hidden position, add position embeddings."},
  {"rows":[{"label":"loss","cells":["L","L","-","L","L","-","L","L"],"bad":[0,1,3,4,6,7]}],"note":"Reconstruction loss only on the 6 masked patches; then discard the decoder and keep the encoder."}]}
```

## Worked example

One anchor in SimCLR with cosine similarity 0.9 to its partner and 0.2, -0.3 to two negatives.

With \( \tau = 0.5 \): logits are 1.8, 0.4, -0.6. Softmax gives 0.748, 0.184, 0.068, so the loss is \( -\ln 0.748 = 0.291 \).

With \( \tau = 0.1 \): logits are 9, 2, -3. Softmax gives 0.9991, 0.0009, ~0, loss 0.0009. Lower temperature makes the loss focus on whichever negatives are closest: a built-in hard-negative mining knob.

**Collapse in numbers.** If every view maps to the same vector, all \( 2N-1 \) candidates tie, so each loss term equals \( \log(2N-1) \). With \( N = 8 \) that is \( \log 15 = 2.708 \), the same as random features. Negatives make collapse expensive; this is exactly what BYOL and DINO must replace with something else.

> [!TRY]
> NT-Xent, collapse, DINO centering, the EMA teacher and MAE masking, all in NumPy.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
>
> def nt_xent(z, tau=0.5):
>     z = z / np.linalg.norm(z, axis=1, keepdims=True)      # cosine similarity on the unit sphere
>     sim = z @ z.T / tau                                    # (2N, 2N)
>     np.fill_diagonal(sim, -np.inf)                         # a view is never its own negative
>     n2 = len(z); N = n2 // 2
>     pos = np.concatenate([np.arange(N, n2), np.arange(N)]) # row i's partner view
>     m = sim.max(1, keepdims=True)
>     lse = (m + np.log(np.exp(sim - m).sum(1, keepdims=True))).ravel()
>     return (lse - sim[np.arange(n2), pos]).mean()
>
> N, D = 8, 16
> base = rng.normal(size=(N, D))
> aligned = np.concatenate([base + 0.1 * rng.normal(size=(N, D)), base + 0.1 * rng.normal(size=(N, D))])
> random_ = rng.normal(size=(2 * N, D))
> collapsed = 1 + 1e-4 * rng.normal(size=(2 * N, D))       # every image -> the same vector
> print("aligned  :", round(nt_xent(aligned), 3))
> print("random   :", round(nt_xent(random_), 3))
> print("collapsed:", round(nt_xent(collapsed), 3), "vs log(2N-1) =", round(np.log(2 * N - 1), 3))
>
> for tau in (0.5, 0.1):                                    # the worked example
>     logits = np.array([0.9, 0.2, -0.3]) / tau
>     p = np.exp(logits) / np.exp(logits).sum()
>     print(f"tau={tau}: probs={p.round(4)} loss={-np.log(p[0]):.4f}")
>
> def softmax(x, T):
>     e = np.exp((x - x.max(1, keepdims=True)) / T); return e / e.sum(1, keepdims=True)
> t_logits = rng.normal(size=(6, 5)) + np.array([3.0, 0, 0, 0, 0])   # dimension 0 dominates
> center = t_logits.mean(0)
> print("argmax without centering:", softmax(t_logits, 0.04).argmax(1))
> print("argmax with centering   :", softmax(t_logits - center, 0.04).argmax(1))
>
> teacher, student, m = 0.0, 1.0, 0.996                     # EMA: teacher trails the student
> for _ in range(1000): teacher = m * teacher + (1 - m) * student
> print("teacher after 1000 EMA steps:", round(teacher, 3))
>
> keep = np.sort(rng.permutation(196)[:49])                  # MAE: keep 25% of 196 patches
> print("visible:", len(keep), "of 196; first ids:", keep[:6])
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

def nt_xent(z1, z2, tau=0.2):                     # z1, z2: (N, D) projections of two views
    z = F.normalize(torch.cat([z1, z2]), dim=1)   # (2N, D)
    sim = z @ z.T / tau                            # (2N, 2N)
    sim.fill_diagonal_(float("-inf"))
    N = z1.shape[0]
    targets = torch.cat([torch.arange(N, 2 * N), torch.arange(N)]).to(z.device)
    return F.cross_entropy(sim, targets)           # softmax over the 2N-1 other views

@torch.no_grad()
def ema_update(teacher, student, m=0.996):         # BYOL / DINO / MoCo key encoder
    for pt, ps in zip(teacher.parameters(), student.parameters()):
        pt.mul_(m).add_(ps.detach(), alpha=1 - m)

def mae_random_masking(x, mask_ratio=0.75):        # x: (B, L, D) patch embeddings
    B, L, D = x.shape
    n_keep = int(L * (1 - mask_ratio))
    noise = torch.rand(B, L, device=x.device)
    ids_shuffle = noise.argsort(dim=1)             # random permutation per image
    ids_restore = ids_shuffle.argsort(dim=1)       # inverse permutation to unshuffle later
    ids_keep = ids_shuffle[:, :n_keep]
    x_vis = x.gather(1, ids_keep[..., None].expand(-1, -1, D))   # (B, n_keep, D)
    mask = torch.ones(B, L, device=x.device)
    mask[:, :n_keep] = 0
    mask = mask.gather(1, ids_restore)             # 1 = masked, in original patch order
    return x_vis, mask, ids_restore

z1, z2 = torch.randn(8, 128), torch.randn(8, 128)
print(nt_xent(z1, z2))
x_vis, mask, _ = mae_random_masking(torch.randn(2, 196, 768))
print(x_vis.shape, mask.sum(1))                    # torch.Size([2, 49, 768]) tensor([147., 147.])
```

> [!KEY]
> Every SSL method is "pick an invariance, then prevent collapse". Contrastive methods prevent it with negatives; BYOL and DINO with asymmetry (predictor or centering + sharpening) and an EMA teacher; MAE by predicting the data itself, which cannot collapse.

> [!PITFALL]
> Augmentations are not a detail; they are the definition of the task. SimCLR without colour jitter learns to match crops by colour histogram, a shortcut. Conversely, an augmentation that destroys what you need (heavy colour jitter for a flower-species task) teaches invariance to the very thing you care about.

> [!PITFALL]
> MAE features look weak under a linear probe (ViT-L: 75.8% on ImageNet) yet fine-tune superbly (85.9%), while DINO features are excellent frozen (ViT-B/8: 80.1% linear). "Which SSL method is best?" has no answer without "evaluated how?" (next-but-one lesson).

> [!DEEP] Why non-contrastive methods do not collapse, and where SSL went next
> **BYOL's mystery.** With no negatives, the constant solution minimises the loss, yet training does not find it. SimSiam (Chen and He, "Exploring Simple Siamese Representation Learning", 2021) removed the EMA and showed that the **stop-gradient plus predictor** asymmetry is what matters: without stop-gradient, it collapses immediately. One analysis (Tian, Chen, Ganguli, 2021) shows the predictor's eigenspace aligns with the feature correlation matrix, so the dynamics, not the loss, avoid the trivial fixed point. An early hypothesis that BatchNorm leaks negatives through batch statistics was refuted by "BYOL works even without batch statistics" (Richemond et al., 2020) using GroupNorm plus weight standardisation.
>
> **Redundancy reduction.** Barlow Twins (Zbontar et al., 2021) pushes the cross-correlation matrix of the two views' embeddings toward identity; VICReg (Bardes, Ponce, LeCun, 2022) adds explicit variance and covariance terms. Collapse is prevented by a regulariser on the embedding statistics instead of negatives or asymmetry.
>
> **InfoNCE as mutual information.** With \( N \) candidates, \( I(v_1; v_2) \ge \log N - \mathcal{L}_{\text{InfoNCE}} \) (van den Oord et al., "Representation Learning with Contrastive Predictive Coding", 2018). The bound is capped at \( \log N \), one reason more negatives help; but Tschannen et al. (2020) showed that tighter MI bounds do not give better features, so the inductive biases of the encoder and augmentations matter more than the MI story.
>
> **Predict in latent space.** I-JEPA (Assran et al., 2023) masks large blocks and predicts the *teacher's features* of the hidden region instead of pixels: semantic targets without hand-made augmentations. V-JEPA (2024) and V-JEPA 2 (2025) apply the same idea to video.
>
> **Foundation scale.** DINOv2 (Oquab et al., 2023) combined DINO's image-level loss with iBOT's masked patch-level loss, a KoLeo regulariser to spread features, and a curated 142M-image dataset (LVD-142M) built by retrieval-based deduplication and balancing. Its frozen features rival supervised and CLIP features on classification and beat them on dense tasks (depth, segmentation). DINOv3 (2025) scales to 7B parameters and 1.7B images and adds Gram anchoring to stop dense patch features degrading during long training. Lesson from the scaling era: data curation matters as much as the loss.

> [!REMEMBER]
> - Two views of one image should agree; collapse is the trivial way to agree, and each method has its own guard against it.
> - SimCLR/MoCo: InfoNCE with negatives (big batch or queue + momentum encoder). BYOL/DINO: EMA teacher, no negatives. MAE: mask 75%, encode visible only, reconstruct pixels.
> - Frozen-feature quality (DINO) and fine-tuning quality (MAE) are different properties.

### Interview angle

"How does BYOL avoid collapse without negatives?" Strong answer: the loss alone would allow collapse; the asymmetric architecture (predictor on one branch, stop-gradient and EMA on the other) changes the training dynamics so the constant solution is not reached in practice. Cite SimSiam's ablation that removing stop-gradient collapses instantly.

### Check yourself
- What is representation collapse and why is it the central risk in SSL? :: Mapping every input to the same vector trivially makes all views agree; the loss must be designed so that this cheat is not optimal or not reachable.
- In SimCLR's NT-Xent, what plays the role of the class label? :: The index of the other view of the same image among the 2N−1 candidate views.
- Why does MoCo use a momentum encoder for its queue? :: Keys from many past batches must come from a slowly changing encoder to stay consistent with each other; a fast-changing encoder would make old keys stale.
- What two operations stop DINO from collapsing? :: Centering the teacher outputs (prevents one dimension dominating) and sharpening with a low teacher temperature (prevents uniform outputs).
- Why is MAE's encoder cheap to pre-train? :: It runs only on the 25% visible patches; mask tokens are added only in the small decoder.

### Flashcards
- NT-Xent (SimCLR 2020) :: −log softmax over 2N−1 views of cos(z_i, z_j)/τ with the partner view as the target.
- MoCo (2019) :: Contrastive learning with a 65,536-key queue of negatives encoded by a momentum (EMA, m = 0.999) encoder.
- BYOL (2020) :: Online net + predictor regresses an EMA target's projection of another view; no negatives; stop-gradient asymmetry prevents collapse.
- DINO (2021) :: Student matches EMA teacher's softmax via cross-entropy; teacher centered and sharpened (τ_t ≈ 0.04); multi-crop.
- MAE (2021) :: Mask 75% of patches, encoder on visible only, light decoder reconstructs normalised pixels; loss on masked patches.
- BEiT (2021) :: BERT-style masked image modelling predicting discrete dVAE visual-token ids for ~40% block-masked patches.
- SimSiam finding (2021) :: Stop-gradient (with a predictor) is the essential ingredient that prevents collapse in non-contrastive Siamese SSL.
- DINOv2 (2023) :: DINO + iBOT patch loss + KoLeo on curated LVD-142M; strong frozen features for global and dense tasks.

# CLIP in depth, and SigLIP
<!-- mins: 20 | tags: clip, siglip, infonce, contrastive, zero-shot, vision-language -->

> [!TLDR]
> CLIP (OpenAI, 2021) trains an image encoder and a text encoder so that matching image–caption pairs have high cosine similarity and mismatched pairs low, using a symmetric softmax cross-entropy over a batch similarity matrix (InfoNCE). The result is an open-vocabulary classifier: write the class names as sentences and pick the closest. SigLIP (Google, 2023) replaces the batch-wide softmax with an independent sigmoid per pair, which is simpler to scale and better at small batches; SigLIP encoders are now the default vision towers of many VLMs.

> [!DEF] CLIP (Contrastive Language–Image Pre-training)
> OpenAI's 2021 method and model that trains an image encoder and a text encoder together on image–caption pairs from the web, so that an image and its own caption get similar embeddings and mismatched pairs get dissimilar ones.
> *Example:* the embedding of a corgi photo is closest to the embedding of "a photo of a corgi" among thousands of captions.

> [!DEF] Zero-shot classification
> Classifying inputs into categories the model was never explicitly trained to output, typically by describing each category in text and choosing the description whose embedding best matches the input's embedding.
> *Example:* CLIP labels an image "electric scooter" by comparing it with the text embeddings of "a photo of a {class}." for each candidate class.

> [!DEF] SigLIP (Sigmoid loss for Language–Image Pre-training)
> A Google variant of CLIP that scores every image–text pair in the batch as an independent yes/no question with a sigmoid (logistic) loss, instead of a softmax that makes each pair compete with the whole batch.
> *Example:* in a batch of 4, SigLIP has 4 "match" and 12 "no match" binary terms.

> [!DEF] Vision-language model (VLM)
> A model that takes images and text as input and generates text, usually built by feeding the patch features of a pretrained image encoder (such as CLIP or SigLIP), through a small projection layer, into a large language model.
> *Example:* LLaVA, which answers "What is the dog holding?" about an uploaded photo.

## The problem

A supervised ImageNet model knows exactly 1000 concepts. Adding "electric scooter" means collecting labels and retraining. Meanwhile, the internet holds hundreds of millions of images with free, natural-language descriptions covering an unbounded vocabulary.

Predicting the caption word by word is one way to use them, but CLIP's authors measured it to be slow: a Transformer captioner learned ImageNet zero-shot about 3× slower than predicting a bag of words, and switching to a contrastive objective made learning a further ~4× more efficient. The trick is to ask an easier question: not "write the caption" but "which caption in this batch belongs to this image?".

## The intuition

```diagram
{"type":"flow","title":"CLIP: two towers, one shared space","nodes":[
 {"id":"i","label":"Images","sub":"batch of B","kind":"tensor","col":0,"row":0},
 {"id":"t","label":"Captions","sub":"same B, aligned","kind":"tensor","col":0,"row":1},
 {"id":"ie","label":"Image encoder","sub":"ViT or ResNet + linear","col":1,"row":0},
 {"id":"te","label":"Text encoder","sub":"Transformer + linear","col":1,"row":1},
 {"id":"s","label":"B×B cosine matrix","sub":"× learned scale t","col":2,"row":0.5,"hl":true}],
 "edges":[{"from":"i","to":"ie"},{"from":"t","to":"te"},{"from":"ie","to":"s","label":"I (B×d)"},{"from":"te","to":"s","label":"T (B×d)"}],
 "caption":"The diagonal holds the B true pairs; every off-diagonal cell is a free negative."}
```

> [!ANALOGY]
> A memory card game with B photos and B captions face up. You score by matching each photo to its caption and each caption to its photo. With 32,768 cards on the table you cannot win by noticing "it's an animal"; you have to notice "a corgi wearing a red scarf on a beach". Bigger tables force finer distinctions.

## How it works

> [!DEF] Temperature (softmax temperature)
> A positive number \( \tau \) that logits are divided by before a softmax: a small \( \tau \) makes the output distribution sharper (closer to all-or-nothing), a large \( \tau \) makes it flatter. Its reciprocal \( t = 1/\tau \) is often called the logit scale.
> *Example:* logits [0.9, 0.2] give probabilities [0.67, 0.33] at \( \tau = 1 \) but [0.999, 0.001] at \( \tau = 0.1 \).

Let \( I_i \) and \( T_j \) be the L2-normalised image and text embeddings. The logit matrix is

$$
L_{ij} = t \cdot I_i^\top T_j, \qquad t = e^{t'}
$$

\( I_i^\top T_j \) is a cosine similarity in \( [-1, 1] \), and \( t \) is a learned scale (inverse temperature), parameterised as \( e^{t'} \) so it stays positive. CLIP initialises \( t = 1/0.07 \approx 14.3 \) and clips it at 100.

**Deriving InfoNCE.** Treat row \( i \) as a classification problem: "which of the \( B \) captions is image \( i \)'s?". A softmax over the row and cross-entropy against the correct index \( i \) gives the image-to-text loss; doing the same down each column gives text-to-image:

$$
\mathcal{L} = \frac{1}{2B}\sum_{i=1}^{B}\Big[-\log \frac{e^{L_{ii}}}{\sum_{j} e^{L_{ij}}} \;-\; \log \frac{e^{L_{ii}}}{\sum_{j} e^{L_{ji}}}\Big]
$$

That is the whole loss: one line of code with `cross_entropy(L, arange(B))` and its transpose.

**What the gradient does.** For row \( i \) with softmax probabilities \( p_{ij} \), the derivative of the row loss with respect to each logit is

$$
\frac{\partial \ell_i}{\partial L_{ij}} = p_{ij} - \mathbb{1}[j = i]
$$

The positive logit is pushed up with strength \( 1 - p_{ii} \); each negative is pushed down with strength \( p_{ij} \), its current probability. Negatives that already look wrong get almost no push, confusable ones get most of it: automatic hard-negative mining, sharpened by a larger \( t \).

```diagram
{"type":"matrix","title":"Similarity heatmap (3 pairs)","rows":["img: dog","img: cat","img: car"],"cols":["a dog","a cat","a car"],"scale":"heat","digits":2,
 "values":[[0.30,0.10,0.05],[0.12,0.28,0.15],[0.02,0.08,0.25]],"hl":[[0,0],[1,1],[2,2]],
 "steps":[
  {"note":"Cosine similarities. The diagonal holds the true pairs; values are small because CLIP's embeddings live in narrow cones."},
  {"values":[[0.82,0.11,0.07],[0.14,0.68,0.18],[0.08,0.14,0.78]],"note":"Image→text: softmax of each row of 10·S. Loss = mean of −log(diagonal) = 0.278."},
  {"values":[[0.82,0.13,0.09],[0.13,0.77,0.24],[0.05,0.10,0.67]],"hl":[[1,2]],"note":"Text→image: softmax of each column. 'a car' leaks 0.24 to the cat image, so that cell gets the biggest push down."}],
 "caption":"Same matrix, two softmaxes: rows ask 'which caption?', columns ask 'which image?'."}
```

> [!DEF] Prompt ensembling
> Building each class's text embedding as the average of the embeddings of many differently worded prompts for that class, which makes zero-shot classification less sensitive to any one wording.
> *Example:* averaging "a photo of a dog.", "a drawing of a dog." and "a blurry photo of a dog." into one "dog" vector.

**Zero-shot classification.** Embed one sentence per class, such as "a photo of a {class}.", and predict the class whose text embedding is closest to the image. Averaging the text embeddings of many templates ("a blurry photo of a {}", "a drawing of a {}", 80 in the paper) is **prompt ensembling**; prompt engineering plus ensembling added almost 5 points on average across CLIP's 36 evaluation datasets.

**Scale.** CLIP trained on 400M pairs (the WIT dataset) with batch 32,768. Its ViT-L/14 at 336 px reached 76.2% zero-shot ImageNet top-1, matching a supervised ResNet-50 without using a single ImageNet label, and was far more robust on shifted test sets (sketches, renditions).

**SigLIP** (Zhai, Mustafa, Kolesnikov, Beyer, "Sigmoid Loss for Language Image Pre-Training", 2023) treats every cell as an independent binary question "is this a match?":

$$
\mathcal{L} = -\frac{1}{B}\sum_{i=1}^{B}\sum_{j=1}^{B} \log \sigma\big(z_{ij}\,(t\, I_i^\top T_j + b)\big), \qquad z_{ij} = \begin{cases} +1 & i = j \\ -1 & i \ne j \end{cases}
$$

\( \sigma \) is the logistic sigmoid, \( b \) a learned bias, and \( z_{ij} \) the label of the pair. There are \( B \) positives and \( B^2 - B \) negatives, so SigLIP initialises \( b = -10 \) (and \( t = 10 \)): at the start the model predicts "no match" for everything, matching the prior and avoiding huge early gradients from the negatives.

```diagram
{"type":"compare","title":"CLIP vs SigLIP loss","cols":[
 {"title":"CLIP (softmax)","points":["Each row and column normalised over the batch","Needs all B×B logits on every device (all-gather)","Quality keeps improving with batch size to ~100k","Probabilities compete: a cell's meaning depends on its row"],"verdict":"Relative ranking"},
 {"title":"SigLIP (sigmoid)","points":["Each cell is an independent binary label","Can be computed in chunks, device by device","Better below 16k batch; saturates near 32k","Bias b = −10 handles the 1 : B−1 imbalance"],"verdict":"Absolute match score","hl":true}]}
```

## Worked example

Take the 3×3 similarity matrix above and \( t = 10 \).

Row "img: dog" has logits 3.0, 1.0, 0.5. Exponentials: 20.09, 2.72, 1.65, sum 24.46, so \( p_{\text{dog}} = 0.821 \) and that row's loss is \( -\ln 0.821 = 0.197 \). Averaging all three rows gives 0.278; the columns give 0.291; the CLIP loss is their mean, 0.285.

Temperature matters enormously. At \( t = 1 \) the diagonal probabilities are only about 0.37–0.39 (near uniform, loss 0.98); at \( t = 100 \) they are essentially 1. Too low a scale cannot express confidence; too high a scale makes gradients vanish for all but the hardest negatives. That is why CLIP learns \( t \).

**SigLIP at initialisation** (\( t = 10, b = -10 \)): the true pair "dog/a dog" has logit \( 10(0.30) - 10 = -7 \), probability \( \sigma(-7) = 0.0009 \), loss 7.0. The negative "dog/a cat" has logit \( 1 - 10 = -9 \); its label is \( -1 \), so its loss is \( -\log \sigma(9) = 0.0001 \). Early learning is driven by the positives, exactly as intended.

> [!TRY]
> CLIP and SigLIP losses, a numerical check of the gradient \( p - \text{onehot} \), and zero-shot prediction.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(1)
>
> def l2n(x): return x / np.linalg.norm(x, axis=1, keepdims=True)
> def log_softmax(x, axis):
>     m = x.max(axis, keepdims=True); return x - m - np.log(np.exp(x - m).sum(axis, keepdims=True))
>
> B, D = 4, 32
> shared = rng.normal(size=(B, D))                        # "concepts" both towers should agree on
> img = l2n(shared + 1.5 * rng.normal(size=(B, D)))       # (B, D) image embeddings
> txt = l2n(shared + 1.5 * rng.normal(size=(B, D)))       # (B, D) text embeddings
> S = img @ txt.T                                         # (B, B) cosine similarities
> print(np.round(S, 2))
>
> def clip_loss(S, t=1 / 0.07):
>     L = t * S
>     return (-np.diag(log_softmax(L, 1)).mean() - np.diag(log_softmax(L, 0)).mean()) / 2
>
> def siglip_loss(S, t=10.0, b=-10.0):
>     z = 2 * np.eye(len(S)) - 1                          # +1 for matching pairs, -1 otherwise
>     return np.logaddexp(0, -z * (t * S + b)).sum() / len(S)   # -log sigmoid(z * logit), stable
>
> print("CLIP loss  :", round(clip_loss(S), 4))
> print("SigLIP loss:", round(siglip_loss(S), 4))
>
> L = 3 * S; eps = 1e-6                                   # check d(row CE)/d(logits) = softmax - onehot
> def row_ce(L): return -np.diag(log_softmax(L, 1)).sum()
> analytic = np.exp(log_softmax(L, 1)) - np.eye(B)
> numeric = np.zeros_like(L)
> for i in range(B):
>     for j in range(B):
>         Lp = L.copy(); Lp[i, j] += eps
>         numeric[i, j] = (row_ce(Lp) - row_ce(L)) / eps
> print(f"max |analytic - numeric| = {np.abs(analytic - numeric).max():.1e}")
>
> classes = ["dog", "cat", "car", "tree"]                 # zero-shot: nearest class text embedding
> query = l2n(shared[2:3] + 0.5 * rng.normal(size=(1, D)))
> print("zero-shot prediction:", classes[int((query @ txt.T).argmax())])
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

class ContrastiveHead(nn.Module):
    def __init__(self, kind="clip"):
        super().__init__()
        self.kind = kind
        t0 = 1 / 0.07 if kind == "clip" else 10.0
        self.log_t = nn.Parameter(torch.tensor(t0).log())       # learn log t so that t stays positive
        self.b = nn.Parameter(torch.tensor(-10.0)) if kind == "siglip" else None

    def forward(self, img_emb, txt_emb):                         # (B, D), (B, D)
        img, txt = F.normalize(img_emb, dim=-1), F.normalize(txt_emb, dim=-1)
        t = self.log_t.exp().clamp(max=100)                      # CLIP caps the scale at 100
        logits = t * img @ txt.T                                 # (B, B)
        B = logits.shape[0]
        if self.kind == "clip":
            target = torch.arange(B, device=logits.device)
            return (F.cross_entropy(logits, target) + F.cross_entropy(logits.T, target)) / 2
        labels = 2 * torch.eye(B, device=logits.device) - 1     # +1 match, -1 non-match
        return -F.logsigmoid(labels * (logits + self.b)).sum() / B

img, txt = torch.randn(16, 512), torch.randn(16, 512)
print(ContrastiveHead("clip")(img, txt), ContrastiveHead("siglip")(img, txt))

# Zero-shot with a pretrained model (pip install open_clip_torch):
# model, _, preprocess = open_clip.create_model_and_transforms("ViT-B-32", pretrained="laion2b_s34b_b79k")
# tok = open_clip.get_tokenizer("ViT-B-32")
# txt = F.normalize(model.encode_text(tok([f"a photo of a {c}." for c in classes])), dim=-1)
# probs = (100 * F.normalize(model.encode_image(x), dim=-1) @ txt.T).softmax(-1)
```

> [!KEY]
> CLIP's loss is just cross-entropy where the "classes" are the other items in the batch. Everything else (zero-shot classification, retrieval, the gradient as soft hard-negative mining) follows from that one sentence.

> [!PITFALL]
> CLIP embeddings behave partly like a bag of words. They are weak at counting, spatial relations ("mug left of the laptop"), attribute binding and negation: see Winoground (Thrush et al., 2022) and "When and why vision-language models behave like bags-of-words" (Yuksekgonul et al., 2023). The contrastive task rarely needs word order, because batch negatives seldom differ only in order.

> [!PITFALL]
> In-batch "negatives" can be true matches: two captions "a photo of a dog" in one batch, or near-duplicate web images. The softmax loss then pushes apart things that should be close. Deduplication, larger and more diverse batches, or soft targets mitigate it.

> [!DEEP] What experts know about contrastive image-text training
> **Mutual information view.** InfoNCE with \( B \) candidates gives \( I(\text{image}; \text{text}) \ge \log B - \mathcal{L} \). Chance-level loss is \( \log B \) (10.4 for \( B = 32{,}768 \)), a useful sanity check at step 0.
>
> **Distributed implementation.** Each device holds a local batch but needs every other device's embeddings as negatives. Standard practice: all-gather the embeddings (not the images), compute the local rows of the global logit matrix, and let gradients flow only through local embeddings. Memory scales with \( B_{\text{local}} \times B_{\text{global}} \). SigLIP avoids the global normalisation: devices pass text-embedding chunks around a ring and accumulate independent sigmoid terms, so the full matrix never has to exist at once.
>
> **The modality gap.** Liang et al. ("Mind the Gap", NeurIPS 2022) showed image and text embeddings occupy two separate narrow cones on the sphere, which is why raw cosines are around 0.2–0.35 even for perfect matches. It arises from initialisation and is preserved by the temperature-scaled loss; it does not stop ranking from working but matters when mixing modalities in one index.
>
> **Data is the real lever.** OpenCLIP's scaling laws (Cherti et al., 2023) on LAION-2B, DataComp (Gadre et al., 2023, which fixed the model and let people compete on data filtering), and MetaCLIP (Xu et al., 2023, which reproduced CLIP's curation by balancing pairs over 500k metadata entries) all showed that curation beats raw scale at fixed compute.
>
> **SigLIP 2** (Tschannen et al., February 2025) keeps the sigmoid loss and adds a captioning decoder with localisation (LocCa), self-distillation and masked prediction for better dense features, multilingual data with de-biasing, and a NaFlex variant that handles native aspect ratios and variable resolution. It is a common choice for the vision tower of open VLMs.
>
> **Using CLIP inside VLMs.** LLaVA-style models take the patch tokens (not the pooled embedding) from the penultimate layer of a CLIP or SigLIP ViT, project them into the LLM's embedding space, and fine-tune. The contrastive pre-training gives those patches language-aligned semantics; the LLM supplies composition and reasoning that CLIP itself lacks.

> [!REMEMBER]
> - Logits \( = t \cdot \cos(I_i, T_j) \); CLIP = symmetric cross-entropy with targets on the diagonal; learned \( t \) initialised at 1/0.07, capped at 100.
> - Gradient \( p_{ij} - \mathbb{1}[i=j] \): confusable negatives get the strongest push.
> - SigLIP = independent sigmoid per pair, \( t = 10, b = -10 \) at init; better at small batch, easier to shard.

### Interview angle

Be ready to write the CLIP loss in four lines, explain why it is symmetric, derive the gradient, and contrast with SigLIP. Then mention limitations (bags of words, modality gap) and the data-curation results; that combination signals depth.

### Check yourself
- Why does CLIP's batch size matter so much? :: Every other item in the batch is a negative; more negatives make the classification harder, force finer features and raise the log B ceiling of the InfoNCE bound.
- How do you do zero-shot classification with CLIP? :: Embed a prompt like "a photo of a {class}." for each class (ideally averaged over templates), then pick the class with highest cosine similarity to the image embedding.
- Derive the gradient of row-wise InfoNCE w.r.t. logit L_ij. :: Softmax cross-entropy gives p_ij − 1[j = i]: the positive is pushed up by 1 − p_ii, each negative down by its own probability.
- Why does SigLIP initialise its bias to −10? :: There are B−1 negatives per positive; starting with every pair predicted "no match" matches that prior and prevents a flood of large negative-pair gradients early on.
- Name two systematic weaknesses of CLIP embeddings. :: Poor compositionality (word order, spatial relations, attribute binding, negation) and poor counting; also sensitivity to typographic attacks.

### Flashcards
- CLIP (Radford et al. 2021) :: Dual encoders trained on 400M image–text pairs with symmetric InfoNCE; zero-shot 76.2% ImageNet (ViT-L/14@336).
- CLIP logit scale :: t = exp(t′), learned, initialised to 1/0.07 ≈ 14.3, clipped at 100.
- InfoNCE gradient :: ∂ℓ/∂L_ij = p_ij − 1[i = j]; negatives are weighted by their current probability (soft hard-negative mining).
- Prompt ensembling :: Average text embeddings over many templates per class; ~5 points average zero-shot gain in CLIP.
- SigLIP loss (2023) :: −(1/B) Σ_ij log σ(z_ij (t·cos + b)), z = +1 on diagonal, −1 elsewhere; init t = 10, b = −10.
- SigLIP batch finding :: Beats softmax below 16k batch; both saturate around 32k.
- Modality gap (2022) :: Image and text embeddings sit in separate cones, so matched cosines are low (~0.3) but rankings still work.
- SigLIP 2 (2025) :: Sigmoid loss + captioning/localisation decoder, self-distillation, masked prediction, multilingual, NaFlex resolution.

# Evaluating representations: kNN, linear probe, fine-tuning
<!-- mins: 15 | tags: evaluation, linear-probe, knn, fine-tuning, transfer, robustness -->

> [!TLDR]
> A pre-trained encoder is judged by how cheaply it solves tasks it was not trained for. Three standard protocols trade cost for adaptability: **kNN** on frozen features (no training), a **linear probe** (train one linear layer on frozen features), and **full fine-tuning** (train everything, usually with layer-wise learning-rate decay). They can rank models differently, so a serious comparison reports several, plus dense-task, few-shot and robustness results.

> [!DEF] k-nearest-neighbour classifier (kNN)
> A classifier with no trained parameters: it labels a test input by finding the \( k \) training inputs whose features are most similar to it and letting them vote on the label.
> *Example:* with \( k = 3 \), if two of the three closest training images are dogs, the test image is labelled dog (unless the votes are weighted by similarity).

> [!DEF] Linear probe
> An evaluation protocol that freezes a pretrained encoder and trains only one linear classification layer on its features; high accuracy means the needed information is already linearly readable from the representation.
> *Example:* train logistic regression on frozen 768-dim DINO features to predict the 1000 ImageNet classes.

> [!DEF] Fine-tuning
> Continuing to train all (or most) of a pretrained model's weights on a new task, starting from the pretrained values instead of random ones, usually with a small learning rate.
> *Example:* starting from MAE-pretrained ViT-L weights and training the whole network on labelled ImageNet reaches 85.9%.

## The problem

Self-supervised losses are not comparable across methods: a SimCLR loss of 5.2 and a DINO loss of 3.1 say nothing about which encoder is better. Even supervised accuracy on the training task says little about transfer. We need downstream tests that measure the representation itself, not the pre-training objective.

## The intuition

```diagram
{"type":"compare","title":"Three protocols, from cheapest to most adaptive","cols":[
 {"title":"kNN","points":["Backbone frozen, nothing trained","Label = weighted vote of nearest training features","Minutes; no hyperparameters except k, T","Tests local neighbourhood structure"],"verdict":"Is the space already organised?"},
 {"title":"Linear probe","points":["Backbone frozen","Train one linear layer","Tests linear separability","Cheap: features can be cached"],"verdict":"Is the information easy to read?","hl":true},
 {"title":"Fine-tuning","points":["All weights trained","Layer-wise LR decay, ~50–100 epochs","Tests how good an initialisation it is","Expensive; can hide weak features"],"verdict":"Can the features adapt?"}]}
```

> [!ANALOGY]
> Testing a translator. kNN: can they find the closest dictionary entry right now? Linear probe: give them a one-page cheat sheet, can they answer? Fine-tuning: send them on a full course; how good do they get? A translator who struggles with the cheat sheet may still be the best learner on the course.

## How it works

**kNN classifier** (popularised for SSL by Wu et al., "Unsupervised Feature Learning via Non-Parametric Instance Discrimination", 2018; DINO's protocol). L2-normalise all features, find the \( k = 20 \) nearest training features of a test image by cosine similarity \( s_i \), and vote with weights:

$$
\text{score}(c) = \sum_{i \in \mathcal{N}_k} \exp(s_i / T)\; \mathbb{1}[y_i = c]
$$

\( \mathcal{N}_k \) is the set of neighbours, \( y_i \) their labels, \( T = 0.07 \) a temperature that makes the closest neighbours dominate.

**Linear probe.** Freeze the backbone \( f \), extract features once, and fit a multinomial logistic regression:

$$
\min_{W, b}\; \frac{1}{n}\sum_{i=1}^{n} \operatorname{CE}\big(W f(x_i) + b,\; y_i\big) + \lambda \lVert W \rVert^2
$$

\( W, b \) are the only trained parameters and \( \lambda \) is weight decay. Details that move results by several points: which features (CLS token, average-pooled patches, or the concatenation of the last 4 layers' CLS tokens as DINO did for ViT-S), a BatchNorm without affine parameters before the linear layer (MAE), light augmentation, and a learning-rate sweep.

> [!DEF] Layer-wise learning-rate decay (LLRD)
> A fine-tuning schedule that gives each layer its own learning rate, shrinking by a constant factor for every step closer to the input, so early general-purpose layers change little and late task-specific layers change most.
> *Example:* with factor 0.75 and 12 blocks, the first block learns about 24× more slowly than the last one.

**Fine-tuning.** Train everything, starting from the pre-trained weights. For ViTs the standard trick is **layer-wise learning-rate decay** (LLRD, used by BEiT and MAE): number the layers from 0 (the first block) to \( L \) (the head); layer \( l \) gets

$$
\eta_l = \eta \cdot \gamma^{\,L - l}, \qquad \gamma \approx 0.65\text{–}0.75
$$

so early layers (general edges and textures) change little and late layers (task-specific) change most. Fine-tuning also uses the full training recipe (mixup, cutmix, label smoothing, drop path).

> [!DEF] Few-shot learning
> Learning a task from only a handful of labelled examples per class (typically 1 to 25), usually by reusing a pretrained representation.
> *Example:* 5-shot classification averages the features of 5 labelled photos per class into a prototype and assigns each test image to the nearest prototype.

> [!DEF] Out-of-distribution (OOD) data
> Test data drawn from a different distribution than the training data, for example a different style, source or set of conditions, while the label set stays the same; accuracy on it measures robustness.
> *Example:* a model trained on ImageNet photos evaluated on ImageNet-Sketch drawings of the same 1000 classes.

**Beyond ImageNet top-1:**

- **Few-shot**: 1–25 labels per class; nearest class mean (prototype) or logistic regression on frozen features.
- **Transfer suites**: VTAB (Zhai et al., 2019; 19 tasks: natural, specialised, structured) or a dozen fine-grained datasets (Cars, Flowers, Pets).
- **Dense probes**: a linear layer on patch features for segmentation (ADE20K mIoU) or depth (NYUv2 RMSE). Tests whether patch tokens, not just the global vector, are good.
- **Robustness**: ImageNet-V2 (new test set, same protocol), -R (renditions), -Sketch, -A (natural adversarial), ObjectNet (unusual poses and backgrounds).
- **Retrieval**: Recall@K for image–text or instance retrieval.

```diagram
{"type":"bars","title":"Same paper, different verdicts (ImageNet top-1, %)","unit":"%","items":[
 {"label":"MAE ViT-L, linear probe","value":75.8,"note":"weak frozen"},
 {"label":"MAE ViT-L, fine-tuned","value":85.9,"note":"strong init","hl":true},
 {"label":"DINO ViT-B/8, kNN","value":77.4},
 {"label":"DINO ViT-B/8, linear probe","value":80.1}],
 "caption":"MAE loses to DINO on frozen features yet fine-tunes to a much higher number: the protocol chooses the winner."}
```

## Worked example

A test image's three nearest neighbours have cosine similarities 0.90 (cat), 0.80 (dog) and 0.75 (dog).

A plain majority vote says **dog** (2 votes to 1). With DINO's weighting at \( T = 0.07 \): \( e^{0.90/0.07} \approx 383{,}500 \), \( e^{0.80/0.07} \approx 91{,}900 \), \( e^{0.75/0.07} \approx 45{,}000 \). Cat scores 383,500; dog scores 136,900. The weighted vote says **cat**: one very close neighbour outweighs two moderately close ones.

**LLRD with \( \gamma = 0.75 \), 12 blocks, base rate \( 10^{-3} \):** the last block trains at \( 7.5 \times 10^{-4} \), the first at \( 10^{-3} \cdot 0.75^{12} \approx 3.2 \times 10^{-5} \), about 24× smaller.

> [!TRY]
> Run the three protocols on synthetic "frozen features" (NumPy). Then shrink the noise to 1.5 and watch the gaps close.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(2)
>
> C, D = 5, 32
> means = rng.normal(size=(C, D))                        # class centres in a frozen feature space
> def make(n, noise=3.0):
>     y = rng.integers(0, C, n); return means[y] + noise * rng.normal(size=(n, D)), y
> Xtr, ytr = make(400); Xte, yte = make(200)
> def l2n(x): return x / np.linalg.norm(x, axis=1, keepdims=True)
>
> # 1) Linear probe: logistic regression on frozen features
> mu, sd = Xtr.mean(0), Xtr.std(0) + 1e-8               # standardise using train statistics only
> A, At = (Xtr - mu) / sd, (Xte - mu) / sd
> W, b, Y = np.zeros((D, C)), np.zeros(C), np.eye(C)[ytr]
> for _ in range(300):
>     Z = A @ W + b
>     P = np.exp(Z - Z.max(1, keepdims=True)); P /= P.sum(1, keepdims=True)
>     G = (P - Y) / len(A)                               # d(cross-entropy)/d(logits)
>     W -= 0.5 * (A.T @ G + 1e-3 * W); b -= 0.5 * G.sum(0)
> print("linear probe acc:", (np.argmax(At @ W + b, 1) == yte).mean())
>
> # 2) Weighted kNN (DINO protocol: cosine, k = 20, weight exp(s / T), T = 0.07)
> def knn_predict(Xtr, ytr, Xte, k=20, T=0.07):
>     S = l2n(Xte) @ l2n(Xtr).T                          # (n_test, n_train)
>     idx = np.argsort(-S, 1)[:, :k]
>     w = np.exp(np.take_along_axis(S, idx, 1) / T)
>     votes = np.zeros((len(Xte), C))
>     for c in range(C):
>         votes[:, c] = (w * (ytr[idx] == c)).sum(1)
>     return votes.argmax(1)
> print("kNN acc         :", (knn_predict(Xtr, ytr, Xte) == yte).mean())
>
> # 3) Few-shot: 5 labelled images per class, nearest class prototype
> few = np.concatenate([np.where(ytr == c)[0][:5] for c in range(C)])
> protos = np.stack([l2n(Xtr[few][ytr[few] == c]).mean(0) for c in range(C)])
> print("5-shot acc      :", ((l2n(Xte) @ l2n(protos).T).argmax(1) == yte).mean())
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

backbone = nn.Sequential(nn.Linear(32, 64), nn.ReLU(), nn.Linear(64, 64))   # stand-in for a ViT
for p in backbone.parameters():
    p.requires_grad = False                    # frozen: features cannot adapt
backbone.eval()                                # freezes BatchNorm statistics and dropout too
head = nn.Sequential(nn.BatchNorm1d(64, affine=False), nn.Linear(64, 10))   # BN-then-linear, as in MAE
opt = torch.optim.SGD(head.parameters(), lr=0.1, momentum=0.9)

x, y = torch.randn(128, 32), torch.randint(0, 10, (128,))
for step in range(50):
    with torch.no_grad():
        feats = backbone(x)                    # (B, 64); in practice compute once and cache
    loss = F.cross_entropy(head(feats), y)
    opt.zero_grad(); loss.backward(); opt.step()

def llrd_param_groups(blocks, head, base_lr=1e-3, decay=0.75):
    n = len(blocks)                            # blocks ordered input -> output
    groups = [{"params": list(head.parameters()), "lr": base_lr}]
    for i, blk in enumerate(blocks):
        groups.append({"params": list(blk.parameters()), "lr": base_lr * decay ** (n - i)})
    return groups

blocks = [nn.Linear(8, 8) for _ in range(12)]  # e.g. [patch_embed, *vit.blocks] in a real ViT
opt = torch.optim.AdamW(llrd_param_groups(blocks, nn.Linear(8, 2)), weight_decay=0.05)
```

> [!KEY]
> kNN and linear probes measure what the representation already *is*; fine-tuning measures what it can *become*. Contrastive and distillation methods (DINO, CLIP) shine on the first; masked modelling (MAE) shines on the second.

> [!PITFALL]
> Never tune the probe's hyperparameters on the test set. Many SSL papers swept learning rates on ImageNet "val", which is the reported test split; hold out part of the training set instead. Also check for **leakage**: web-scale pre-training data can contain the benchmark's test images (DINOv2 and CLIP both ran deduplication against evaluation sets).

> [!PITFALL]
> Comparisons are only fair at equal resolution, epochs, model size and augmentation. A 448-pixel fine-tune versus a 224-pixel one, or 1600 versus 300 pre-training epochs, can explain the whole "improvement".

> [!DEEP] Evaluation nuances that separate experts
> **ImageNet is saturating.** Beyer et al. ("Are we done with ImageNet?", 2020) relabelled the validation set (ReaL labels) and found many "errors" of top models are label noise or multi-object images. Gains above ~88% top-1 are increasingly noise.
>
> **Accuracy on the line and effective robustness.** Across hundreds of models, out-of-distribution accuracy is a nearly linear function of in-distribution accuracy (Miller et al., "Accuracy on the Line", 2021). What counts is **effective robustness**: being above that line (Taori et al., 2020). CLIP's zero-shot models were a notable exception that sat well above it; fine-tuning them on ImageNet moved them back toward the line. WiSE-FT (Wortsman et al., 2022) recovers robustness by averaging zero-shot and fine-tuned weights.
>
> **Attentive probing.** Masked-modelling features are spread across patch tokens, so a linear layer on one pooled vector under-reports them. A single cross-attention layer with a learned query over frozen patch tokens ("attentive probe") is now common for MIM-style encoders (used by V-JEPA and AIM evaluations).
>
> **Comparing representations directly.** Centered Kernel Alignment (CKA; Kornblith et al., "Similarity of Neural Network Representations Revisited", 2019) measures similarity of two networks' activations on the same inputs, invariant to rotation and isotropic scaling. It revealed, for example, that ViTs have more uniform representations across layers than ResNets.
>
> **Reporting checklist.** Pre-training data and epochs, resolution, which tokens are probed, probe type and hyperparameter search space, number of seeds, and at least one dense and one out-of-distribution benchmark.

> [!REMEMBER]
> - kNN (no training) → linear probe (one layer) → fine-tune (all layers, LLRD): increasing cost, increasing adaptability.
> - Protocols can flip rankings (MAE vs DINO); always say which one you mean.
> - Tune on held-out training data, deduplicate against test sets, compare at equal budgets.

### Check yourself
- Why can't you compare SSL methods by their pre-training loss? :: Each method optimises a different objective with different scales; only downstream task performance measures the representation.
- What does a linear probe test that fine-tuning does not? :: Whether task information is already linearly decodable from frozen features, independent of how well the network can adapt.
- How does DINO's weighted kNN vote work? :: Cosine similarity to the 20 nearest training features, each voting for its label with weight exp(s/0.07).
- What is layer-wise learning-rate decay? :: Layer l gets lr·γ^(L−l) with γ ≈ 0.65–0.75, so early, general layers change less than late, task-specific ones.
- Name two ways a published linear-probe number can be inflated. :: Tuning hyperparameters on the test split, and test images leaking into the pre-training data (also unequal resolution or epochs).

### Flashcards
- kNN evaluation (DINO) :: k = 20 nearest neighbours by cosine on normalised frozen features, votes weighted exp(s/T), T = 0.07.
- Linear probe :: Logistic regression on frozen features; measures linear separability; MAE adds a non-affine BatchNorm before it.
- Fine-tuning protocol :: Train all weights from pre-trained init with full augmentation recipe and layer-wise LR decay.
- LLRD :: η_l = η·γ^(L−l), γ ≈ 0.65–0.75; protects general early layers during fine-tuning.
- MAE vs DINO verdict :: MAE ViT-L linear 75.8% but fine-tuned 85.9%; DINO ViT-B/8 linear 80.1%, kNN 77.4%.
- Effective robustness :: OOD accuracy above the linear trend predicted from in-distribution accuracy (Taori 2020; Miller 2021).
- Attentive probe :: One learned-query cross-attention layer over frozen patch tokens; fairer for masked-modelling encoders.

# Graph neural networks: message passing, GCN, GraphSAGE, GAT
<!-- mins: 20 | tags: gnn, graphs, gcn, graphsage, gat, message-passing, over-smoothing -->

> [!TLDR]
> A graph neural network (GNN) learns a vector for every node by repeatedly letting each node collect **messages** from its neighbours and update itself. After \( k \) layers a node "sees" its \( k \)-hop neighbourhood. GCN averages neighbours with a symmetric degree normalisation, GraphSAGE samples neighbours and concatenates self with neighbour summary (so it generalises to unseen nodes), and GAT learns attention weights over neighbours. Stack too many layers and all nodes become alike: **over-smoothing**.

> [!DEF] Graph neural network (GNN)
> A neural network that operates directly on a graph (nodes joined by edges) and computes a vector for every node, and optionally for edges or the whole graph, by repeatedly combining each node's vector with those of its neighbours using weights shared across all nodes.
> *Example:* predicting each user's interests in a social network from their own profile and their friends' profiles.

> [!DEF] Message passing
> The general GNN layer: every node gathers "messages" (vectors computed from its neighbours' current states), combines them with an order-independent function such as sum, mean, max or attention, and uses the result to update its own state.
> *Example:* after 2 message-passing layers, a node's vector reflects everything within 2 hops of it.

> [!DEF] Graph convolutional network (GCN)
> A GNN (Kipf and Welling, 2017) whose layer replaces each node's features with a degree-normalised average of its own and its neighbours' features, then applies a shared linear map and a nonlinearity; neighbour \( j \)'s contribution to node \( i \) is scaled by \( 1/\sqrt{d_i d_j} \), where \( d \) counts neighbours (plus the self-loop).
> *Example:* on the path A–B–C, B's new value mixes A, B and C with weights 0.41, 0.33, 0.41.

> [!DEF] Over-smoothing
> The tendency of node vectors in a deep GNN to become nearly identical, because each layer averages over neighbourhoods and repeated averaging erases differences between nodes.
> *Example:* after 32 GCN propagation steps on a small connected graph, all nodes have almost the same (degree-scaled) features.

## The problem

Molecules, social networks, citation graphs, road maps, recommendation logs and chip netlists are graphs. They have no grid: a node can have 1 neighbour or 10,000, and the nodes have no natural order. An MLP on a flattened adjacency matrix breaks if you renumber the nodes; a CNN needs a fixed-size, ordered neighbourhood.

> [!DEF] Permutation equivariance
> A property of a function on a set or graph: if you renumber (reorder) the input nodes, the outputs are renumbered in exactly the same way and otherwise unchanged. Its sibling, permutation invariance, means the output does not change at all under reordering.
> *Example:* sum is permutation invariant: sum of {3, 1, 2} = sum of {1, 2, 3}.

So a graph model must be **permutation equivariant** (renumber the nodes and the outputs renumber the same way) and must handle variable-size neighbourhoods with shared weights. The answer is to aggregate neighbours with an order-independent function such as sum, mean, max or attention.

## The intuition

```diagram
{"type":"graph","title":"What node 0 sees after k layers","nodes":[
 {"id":"0","x":0,"y":0},{"id":"1","x":0,"y":2},{"id":"2","x":1.3,"y":1},
 {"id":"3","x":2.7,"y":1},{"id":"4","x":4,"y":0},{"id":"5","x":4,"y":2}],
 "edges":[{"from":"0","to":"1"},{"from":"1","to":"2"},{"from":"0","to":"2"},{"from":"2","to":"3"},{"from":"3","to":"4"},{"from":"4","to":"5"},{"from":"3","to":"5"}],
 "steps":[
  {"hl":["0"],"notes":{"0":"h⁰"},"note":"Layer 0: node 0 knows only its own input features."},
  {"done":["0"],"hl":["1","2"],"hlEdges":[["0","1"],["0","2"]],"notes":{"0":"h¹"},"note":"Layer 1: messages from direct neighbours 1 and 2 arrive."},
  {"done":["0","1","2"],"hl":["3"],"hlEdges":[["0","2"],["2","3"]],"notes":{"0":"h²"},"note":"Layer 2: node 2 had already absorbed node 3, so 3's information reaches 0 through 2."},
  {"done":["0","1","2","3"],"hl":["4","5"],"hlEdges":[["2","3"],["3","4"],["3","5"]],"notes":{"0":"h³"},"note":"Layer 3: the whole graph is in node 0's receptive field; it all squeezes through the single bridge 2–3."}]}
```

> [!ANALOGY]
> Rounds of gossip in a village. In each round everyone tells their neighbours a summary of what they know. After one round you know your friends' news; after three, news from friends of friends of friends. After thirty rounds everyone knows the same village average and nobody's opinion is distinctive any more: that is over-smoothing.

## How it works

**Message passing** (Gilmer et al., "Neural Message Passing for Quantum Chemistry", 2017) is the general template. For node \( i \) at layer \( k \):

$$
m_i = \bigoplus_{j \in \mathcal{N}(i)} \psi\big(h_i^{k}, h_j^{k}, e_{ij}\big), \qquad h_i^{k+1} = \phi\big(h_i^{k}, m_i\big)
$$

\( h_i^k \) is node \( i \)'s vector, \( \mathcal{N}(i) \) its neighbours, \( e_{ij} \) optional edge features, \( \psi \) a message function, \( \bigoplus \) a permutation-invariant aggregator (sum, mean, max, attention) and \( \phi \) an update function. All weights are shared across nodes.

**GCN** (Kipf and Welling, "Semi-Supervised Classification with Graph Convolutional Networks", 2017):

$$
H^{k+1} = \sigma\big(\hat{D}^{-1/2}\hat{A}\hat{D}^{-1/2} H^{k} W^{k}\big), \qquad \hat{A} = A + I
$$

\( A \) is the adjacency matrix, adding \( I \) gives self-loops so a node keeps its own features, \( \hat{D} \) is the diagonal degree matrix of \( \hat{A} \), \( W^k \) a weight matrix and \( \sigma \) a nonlinearity. Per node: neighbour \( j \)'s contribution to \( i \) is scaled by \( 1/\sqrt{d_i d_j} \), so hubs do not drown everyone out.

> [!DEF] GraphSAGE
> A GNN (Hamilton et al., 2017) that, at each layer, samples a fixed number of neighbours per node, aggregates them (mean, max or LSTM) and concatenates the result with the node's own vector before a shared linear map; because it learns functions rather than a vector per node, it is inductive, meaning it can embed nodes never seen in training.
> *Example:* PinSage, a GraphSAGE variant, embedded billions of Pinterest items.

**GraphSAGE** (Hamilton, Ying, Leskovec, "Inductive Representation Learning on Large Graphs", 2017):

$$
h_i^{k+1} = \sigma\Big(W^{k}\,\big[\,h_i^{k} \,\Vert\, \operatorname{AGG}\{h_j^{k} : j \in S(i)\}\,\big]\Big)
$$

\( S(i) \) is a fixed-size random sample of neighbours (for example 25 at hop 1, 10 at hop 2), \( \Vert \) is concatenation (self and neighbourhood kept separate), and AGG is mean, max-pool or LSTM. Sampling bounds the cost per node, and because nothing depends on a fixed node set, the model is **inductive**: it embeds nodes added after training. PinSage (Ying et al., 2018) ran this on Pinterest's 3-billion-node graph.

> [!DEF] Graph attention network (GAT)
> A GNN (Veličković et al., 2018) whose layer weights each neighbour by a learned attention score, normalised with a softmax over that node's neighbourhood, instead of by fixed degree-based weights.
> *Example:* in a citation graph, a paper can learn to listen more to a closely related reference than to a loosely related one.

**GAT** (Veličković et al., "Graph Attention Networks", 2018) learns how much to listen to each neighbour:

$$
\alpha_{ij} = \operatorname{softmax}_{j \in \mathcal{N}(i)}\Big(\operatorname{LeakyReLU}\big(a^\top [W h_i \,\Vert\, W h_j]\big)\Big), \qquad h_i' = \sigma\Big(\sum_{j} \alpha_{ij} W h_j\Big)
$$

\( a \) is a learned vector, and the softmax runs over \( i \)'s neighbourhood only. GAT uses several heads like a Transformer. In fact, a Transformer is a GAT on a fully connected graph with dot-product scores.

**Tasks.** Node classification (label each node), link prediction (score pairs, e.g. \( \sigma(h_u^\top h_v) \)), and graph classification (a **readout** such as sum or mean over all nodes, then an MLP; e.g. molecule toxicity).

**Over-smoothing.** Each GCN layer is a low-pass filter: it replaces a node by a weighted average of its neighbourhood. Repeating it drives all node vectors toward the same direction (on a connected graph, toward the top eigenvector of \( \hat{D}^{-1/2}\hat{A}\hat{D}^{-1/2} \)), so they become indistinguishable (Li, Han, Wu, 2018). That is why most GNNs use 2–4 layers.

## Worked example

Path graph A–B–C with scalar features \( x = (1, 2, 6) \). With self-loops the degrees are \( \hat{d} = (2, 3, 2) \). One GCN propagation (\( W = 1 \), no nonlinearity):

- A: \( \tfrac{1}{2}\cdot 1 + \tfrac{1}{\sqrt{6}}\cdot 2 = 0.5 + 0.816 = 1.316 \)
- B: \( \tfrac{1}{\sqrt{6}}\cdot 1 + \tfrac{1}{3}\cdot 2 + \tfrac{1}{\sqrt{6}}\cdot 6 = 0.408 + 0.667 + 2.449 = 3.524 \)
- C: \( \tfrac{1}{\sqrt{6}}\cdot 2 + \tfrac{1}{2}\cdot 6 = 0.816 + 3 = 3.816 \)

A GraphSAGE mean over neighbours, concatenated with self, would give B the pair \( [2,\; (1+6)/2] = [2, 3.5] \): self and neighbourhood stay separate, which helps on graphs where neighbours tend to differ from you (**heterophily**).

> [!TRY]
> GCN, GraphSAGE and GAT layers, plus a measurement of over-smoothing, in NumPy.
>
> ```python
> import numpy as np
> rng = np.random.default_rng(3)
>
> edges = [(0, 1), (1, 2), (0, 2), (2, 3), (3, 4), (4, 5), (3, 5)]   # two triangles joined by bridge 2-3
> n = 6
> A = np.zeros((n, n))
> for u, v in edges:
>     A[u, v] = A[v, u] = 1
> A_hat = A + np.eye(n)                                   # self-loops: a node keeps its own features
> d = A_hat.sum(1)
> A_norm = A_hat / np.sqrt(np.outer(d, d))                # D^-1/2 (A + I) D^-1/2
>
> def gcn_layer(H, W):
>     return np.maximum(0, A_norm @ H @ W)                # (n, d_out)
>
> def sage_mean_layer(H, W_self, W_neigh):
>     neigh = (A @ H) / A.sum(1, keepdims=True)           # mean of neighbours, self kept separate
>     out = np.maximum(0, H @ W_self + neigh @ W_neigh)
>     return out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-8)
>
> def gat_attention(H, W, a, i, slope=0.2):
>     Wh = H @ W                                          # (n, d')
>     nbrs = np.where(A_hat[i] > 0)[0]                    # neighbours including i itself
>     e = np.array([np.concatenate([Wh[i], Wh[j]]) @ a for j in nbrs])
>     e = np.where(e > 0, e, slope * e)                   # LeakyReLU
>     alpha = np.exp(e - e.max()); alpha /= alpha.sum()   # softmax over the neighbourhood only
>     return dict(zip(nbrs.tolist(), alpha.round(3).tolist()))
>
> X = rng.normal(size=(n, 4))                             # (n, 4) input node features
> W1, W2 = 0.5 * rng.normal(size=(4, 8)), 0.5 * rng.normal(size=(8, 2))
> print("GCN logits shape:", gcn_layer(gcn_layer(X, W1), W2).shape)
> print("SAGE output shape:", sage_mean_layer(X, W1, W1).shape)
> print("GAT weights of node 2:", gat_attention(X, W1, rng.normal(size=16), 2))
>
> Lap = np.eye(n) - A_norm                                # normalised Laplacian
> for k in [0, 1, 2, 4, 8, 16, 32]:
>     Hk = np.linalg.matrix_power(A_norm, k) @ X          # k rounds of propagation, no weights
>     energy = np.trace(Hk.T @ Lap @ Hk) / np.trace(Hk.T @ Hk)
>     print(f"k={k:2d}  normalised Dirichlet energy = {energy:.4f}")   # -> 0: nodes indistinguishable
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

def normalized_adjacency(edge_index, n):          # edge_index: (2, E), both directions listed
    A = torch.zeros(n, n)
    A[edge_index[0], edge_index[1]] = 1.0
    A = A + torch.eye(n)                          # self-loops
    d_inv_sqrt = A.sum(1).rsqrt()
    return d_inv_sqrt[:, None] * A * d_inv_sqrt[None, :]   # (n, n); use sparse tensors for big graphs

class GCN(nn.Module):
    def __init__(self, d_in, d_hid, n_cls, p=0.5):
        super().__init__()
        self.l1, self.l2, self.p = nn.Linear(d_in, d_hid), nn.Linear(d_hid, n_cls), p
    def forward(self, X, A_norm):                 # X: (N, d_in)
        H = F.relu(A_norm @ self.l1(X))           # (N, d_hid): transform, then average neighbours
        H = F.dropout(H, self.p, self.training)
        return A_norm @ self.l2(H)                # (N, n_cls) logits for every node

edges = torch.tensor([[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [3, 5]]).T
edge_index = torch.cat([edges, edges.flip(0)], dim=1)
A_norm = normalized_adjacency(edge_index, 6)
X, y = torch.eye(6), torch.tensor([0, 0, 0, 1, 1, 1])        # one-hot ids as features
train_mask = torch.tensor([True, False, False, False, False, True])   # only 2 labelled nodes
model = GCN(6, 16, 2)
opt = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=5e-4)
for epoch in range(200):
    model.train()
    loss = F.cross_entropy(model(X, A_norm)[train_mask], y[train_mask])  # semi-supervised
    opt.zero_grad(); loss.backward(); opt.step()
model.eval()
print(model(X, A_norm).argmax(1).tolist())        # expected: [0, 0, 0, 1, 1, 1]
# Production: torch_geometric.nn.GCNConv / SAGEConv / GATConv with sparse message passing.
```

> [!KEY]
> A GNN layer = gather neighbour messages with a permutation-invariant aggregator, then update. GCN, GraphSAGE and GAT differ only in how they weight and combine the neighbours: fixed degree weights, sampled mean concatenated with self, or learned attention.

> [!PITFALL]
> Link prediction leaks easily. If the edges you test on are still present in the graph used for message passing, the model just reads them off. Remove validation and test edges from the message-passing graph, and sample negatives fairly.

> [!PITFALL]
> "Deeper is better" does not transfer from CNNs. Beyond a few layers, accuracy usually falls (over-smoothing), and full-batch neighbourhoods explode: with average degree 50, a 3-layer GNN touches up to \( 50^3 = 125{,}000 \) nodes per target. Use neighbour sampling (GraphSAGE), cluster batching (Cluster-GCN) or precomputed propagation (SGC).

> [!DEEP] Expressivity, spectra and where GNNs win in practice
> **Spectral view.** GCN began as a spectral method: filter a graph signal in the eigenbasis of the Laplacian. ChebNet (Defferrard et al., 2016) approximated filters with Chebyshev polynomials; GCN is the first-order, renormalised special case. Its propagation matrix has eigenvalues in \( (-1, 1] \), and repeated application keeps only the component along the top eigenvector: a low-pass filter. SGC (Wu et al., 2019) showed you can drop the nonlinearities, precompute \( \hat{A}^k X \), and fit logistic regression with little loss on citation benchmarks.
>
> **Expressive power.** Xu et al. ("How Powerful are Graph Neural Networks?", 2019) proved message-passing GNNs are at most as powerful as the 1-Weisfeiler–Lehman graph isomorphism test, and reach that bound only with injective aggregation: **sum**, not mean or max. Mean cannot tell a node with neighbours {a, b} from one with {a, a, b, b}; max cannot even count. GIN uses \( h' = \operatorname{MLP}\big((1+\epsilon) h_i + \sum_j h_j\big) \). Higher-order and subgraph GNNs go beyond 1-WL at higher cost.
>
> **Over-squashing.** Distinct from over-smoothing: information from exponentially many distant nodes must pass through a few edges (the bridge 2–3 in the stepper) into a fixed-size vector (Alon and Yahav, 2021). Fixes include graph rewiring (Topping et al., 2022, curvature-based) and adding global attention.
>
> **Graph Transformers.** Full attention between all nodes plus structural encodings (Laplacian eigenvectors, random-walk or shortest-path features; Graphormer, Ying et al., 2021; GPS, Rampášek et al., 2022) avoid squashing but cost \( O(N^2) \).
>
> **Where they matter.** GraphCast (Lam et al., Science 2023) forecasts global weather with message passing on a multi-scale icosahedral mesh and beat the leading operational system on most targets. GNoME (Merchant et al., Nature 2023) used GNNs to propose 2.2 million new crystal structures. Molecular property prediction, fraud rings in transaction graphs and recommendation (PinSage) are standard industrial uses. Equivariant GNNs (E(n)-GNN, Satorras et al., 2021) respect 3-D rotations for physics and chemistry.

> [!REMEMBER]
> - Message passing: aggregate neighbours with a permutation-invariant function, update with shared weights; \( k \) layers = \( k \)-hop receptive field.
> - GCN: \( \hat{D}^{-1/2}(A+I)\hat{D}^{-1/2} H W \). GraphSAGE: sample + concat(self, AGG) → inductive. GAT: learned softmax weights over neighbours.
> - Shallow is normal: over-smoothing (features converge) and over-squashing (bottleneck edges) limit depth; sum aggregation maximises expressivity (GIN, 1-WL).

### Interview angle

Expect "how would you build a fraud or recommendation model on a graph of 1B nodes?". Strong answer: GraphSAGE-style neighbour sampling with mini-batches, inductive embeddings for new users, time-respecting train/test splits, link-prediction negatives, and serving embeddings from an ANN index.

### Check yourself
- Why must a GNN aggregator be permutation invariant? :: Neighbours have no natural order; renumbering the graph must not change a node's representation.
- What do the self-loops and the 1/√(d_i d_j) factor do in GCN? :: Self-loops keep a node's own features in the average; symmetric degree normalisation stops high-degree nodes from dominating and keeps the scale stable.
- What makes GraphSAGE inductive? :: It learns aggregation functions over sampled neighbourhoods rather than per-node embeddings, so it can embed unseen nodes from their features and neighbours.
- What is over-smoothing and why does it happen? :: With many layers node vectors converge to the same values because repeated neighbourhood averaging is a low-pass filter converging to the top eigenvector.
- Why is sum aggregation more expressive than mean? :: Sum is injective on multisets, so it distinguishes neighbourhoods with different counts; mean and max lose multiplicities (GIN, 1-WL bound).

### Flashcards
- Message passing (Gilmer 2017) :: m_i = ⊕_{j∈N(i)} ψ(h_i, h_j, e_ij); h_i' = φ(h_i, m_i); weights shared over nodes.
- GCN layer (Kipf & Welling 2017) :: H' = σ(D̂^(-1/2)(A+I)D̂^(-1/2) H W).
- GraphSAGE (2017) :: Sample fixed neighbours per hop, h' = σ(W[h ‖ AGG(neighbours)]); inductive, scales to billions (PinSage).
- GAT (2018) :: α_ij = softmax_j LeakyReLU(aᵀ[Wh_i ‖ Wh_j]); multi-head weighted neighbour sum.
- Over-smoothing :: Deep propagation makes node features converge (Dirichlet energy → 0); keep GNNs shallow or add residuals/normalisation.
- Over-squashing (2021) :: Exponentially growing receptive field compressed through bottleneck edges into fixed-size vectors.
- GIN / 1-WL (Xu 2019) :: Message-passing GNNs are at most as powerful as 1-WL; sum aggregation with an MLP achieves it.

# Audio and speech: spectrograms, CTC and Whisper
<!-- mins: 20 | tags: audio, speech, asr, spectrogram, mel, ctc, whisper, wav2vec -->

> [!TLDR]
> Audio models rarely look at raw samples directly; they turn the waveform into a **log-Mel spectrogram**, an image of energy per frequency band over time, and then use vision- or Transformer-style encoders on it. Speech recognition must also solve **alignment**: thousands of audio frames map to a few dozen characters with unknown timing. **CTC** (2006) solves it by summing over all alignments with a blank symbol; **Whisper** (OpenAI, 2022) solves it with an encoder–decoder Transformer trained on 680,000 hours of weakly labelled audio.

> [!DEF] Spectrogram
> A 2-D picture of a sound: the signal is cut into short overlapping time windows, the strength of each frequency is measured in every window, and the result is laid out with time on one axis and frequency on the other.
> *Example:* a whistle at 1 kHz shows up as a bright horizontal line at 1 kHz for as long as it lasts.

> [!DEF] Log-Mel spectrogram
> A spectrogram whose frequencies are pooled into bands spaced evenly on the Mel scale (a perceptual pitch scale: roughly linear below 1 kHz, logarithmic above), with the log taken of each band's energy; it is the standard input feature for speech models.
> *Example:* Whisper turns each second of 16 kHz audio into 100 frames × 80 Mel bands.

> [!DEF] Connectionist temporal classification (CTC)
> A loss and decoding scheme for sequence tasks where the input is much longer than the output and the alignment between them is unknown: the model predicts a symbol or a special "blank" at every input frame, and the loss sums the probability of every frame-level path that collapses (merge repeats, delete blanks) to the target.
> *Example:* the frame paths "hh-e-ll-lo" and "h-ee-l-llo" both collapse to "hello".

> [!DEF] Whisper
> OpenAI's speech model (2022): an encoder–decoder Transformer that reads 30-second log-Mel chunks and writes text, trained on 680,000 hours of audio paired with existing web transcripts; special prompt tokens choose the language and task (transcribe, translate to English, timestamps).
> *Example:* `whisper.load_model("turbo").transcribe("talk.mp3")` returns the transcript of an English or Hindi recording.

## The problem

> [!DEF] Automatic speech recognition (ASR)
> The task of converting spoken audio into its written transcript.
> *Example:* dictation on a phone, or generating subtitles for a video.

Speech at 16 kHz is 16,000 numbers per second. The information that matters (which phoneme, which speaker) lives in **which frequencies are present and how they change**, not in individual sample values; the same word said twice has almost no sample-level similarity.

The second problem is alignment. "hello" lasts maybe 50 frames of 10 ms, but you have no label saying which frames are "h" and which are "e". Labelling frame boundaries by hand is impossibly expensive, so the loss itself must figure out the timing.

## The intuition

```diagram
{"type":"flow","title":"A modern speech recogniser","nodes":[
 {"id":"w","label":"Waveform","sub":"16,000 samples/s","kind":"tensor","col":0,"row":0},
 {"id":"s","label":"STFT","sub":"25 ms window, 10 ms hop","col":1,"row":0},
 {"id":"m","label":"Log-Mel","sub":"80 bands × 100 frames/s","kind":"tensor","col":2,"row":0,"hl":true},
 {"id":"e","label":"Encoder","sub":"Conformer / Transformer","col":2,"row":1},
 {"id":"c","label":"CTC head","sub":"per-frame softmax","col":1,"row":2},
 {"id":"d","label":"Text decoder","sub":"autoregressive (Whisper)","col":2,"row":2}],
 "edges":[{"from":"w","to":"s"},{"from":"s","to":"m","label":"|·|², Mel, log"},{"from":"m","to":"e"},{"from":"e","to":"c","label":"option A"},{"from":"e","to":"d","label":"option B"}],
 "caption":"Everything after the log-Mel image is ordinary deep learning; the two heads are two answers to the alignment problem."}
```

> [!ANALOGY]
> A spectrogram is sheet music written by the sound itself: time runs left to right, pitch bottom to top, loudness is ink darkness. Reading speech from it is like reading a song from a piano roll, which is why image-style models work on it.

## How it works

> [!DEF] Short-time Fourier transform (STFT)
> A way of measuring how a signal's frequency content changes over time: slide a short window along the signal and compute the Fourier transform (the breakdown into sine-wave frequencies) of each windowed piece.
> *Example:* 25 ms windows every 10 ms on 16 kHz audio give 100 frames per second, each with 201 frequency bins.

**Short-time Fourier transform.** Cut the signal into overlapping windows and take the Fourier transform of each:

$$
X(m, k) = \sum_{n=0}^{N-1} x[n + mH]\; w[n]\; e^{-2\pi i k n / N}
$$

\( x \) is the waveform, \( m \) the frame index, \( H \) the hop (160 samples = 10 ms at 16 kHz), \( w \) a window (Hann) of length \( N \) (400 samples = 25 ms), and \( k \) the frequency bin. Bin \( k \) corresponds to \( k \cdot f_s / N \) Hz, here 40 Hz per bin, up to the Nyquist frequency \( f_s/2 = 8 \) kHz. The spectrogram is \( |X|^2 \).

**Mel scale.** Human pitch perception is roughly linear below 1 kHz and logarithmic above, so frequencies are pooled by triangular filters equally spaced on the Mel scale:

$$
\text{mel}(f) = 2595 \log_{10}\!\Big(1 + \frac{f}{700}\Big)
$$

Then take the log (loudness perception is logarithmic too, and it compresses a huge dynamic range). Result: an 80 × 100-per-second "image" instead of 16,000 numbers per second.

```diagram
{"type":"plot","title":"The Mel scale","x":[0,8000],"y":[0,3000],"xlabel":"frequency (Hz)","ylabel":"mel","series":[
 {"label":"mel(f)","fn":"2595*log(1+x/700)/log(10)"},{"label":"linear (for reference)","fn":"x*2840/8000","style":"dashed"}],
 "marks":[{"x":1000,"label":"1 kHz"}],
 "caption":"Below 1 kHz the curve is steep (fine resolution where vowels live); above it, many Hz share one Mel band."}
```

**CTC** (Graves, Fernández, Gomez, Schmidhuber, "Connectionist Temporal Classification", 2006). The encoder outputs, for every frame \( t \), a softmax over characters plus a special **blank** symbol "-". A frame-level path \( \pi \) maps to text through a collapse function \( \mathcal{B} \): merge repeated symbols, then delete blanks. The loss sums over every path that collapses to the target \( y \):

$$
P(y \mid x) = \sum_{\pi \in \mathcal{B}^{-1}(y)} \prod_{t=1}^{T} p_t(\pi_t \mid x), \qquad \mathcal{L}_{\text{CTC}} = -\log P(y \mid x)
$$

There are exponentially many paths, but a forward (dynamic programming) recursion over the extended label "-h-e-l-l-o-" computes the sum in \( O(T \cdot |y|) \), like HMM forward. The blank lets the model emit "nothing yet" and separates genuine double letters.

```diagram
{"type":"array","title":"CTC collapse: merge repeats, then drop blanks","rows":[{"label":"frames","cells":["h","h","-","e","-","l","l","-","l","o"]}],
 "steps":[
  {"note":"Per-frame argmax over 10 frames. Several frames can repeat a letter; '-' is the blank."},
  {"rows":[{"label":"frames","cells":["h","h","-","e","-","l","l","-","l","o"],"dim":[1,6]}],"note":"Step 1: merge consecutive repeats (the second h and the second l vanish)."},
  {"rows":[{"label":"frames","cells":["h","h","-","e","-","l","l","-","l","o"],"dim":[1,6,2,4,7],"ok":[0,3,5,8,9]}],"note":"Step 2: delete blanks. The blank between the l's kept them separate: output 'hello'."},
  {"rows":[{"label":"no blank","cells":["h","e","l","l","o"],"bad":[3]}],"note":"Without a blank between them, 'll' would merge into one l and give 'helo'."}]}
```

**CTC's assumption** is that frames are conditionally independent given the audio: no language model inside. Fixes: decode with beam search plus an external LM, use **RNN-T** (Graves, 2012), which adds a prediction network over previous outputs and is the standard for streaming on-device ASR, or use attention encoder–decoders.

**Self-supervised speech.** wav2vec 2.0 (Baevski et al., 2020) masks spans of latent speech frames and solves a contrastive task against quantised targets; fine-tuned with CTC on just 10 minutes of labels it reached 4.8/8.2 WER on LibriSpeech clean/other. HuBERT (Hsu et al., 2021) predicts cluster ids of masked frames instead (BERT-style).

**Whisper** (Radford et al., "Robust Speech Recognition via Large-Scale Weak Supervision", 2022). An encoder–decoder Transformer trained on 680,000 hours of web audio paired with existing transcripts. Audio is cut into 30-second chunks → log-Mel (80 bands; 128 in large-v3) at 100 frames/s = 3,000 frames → two 1-D convolutions (the second with stride 2) → 1,500 encoder positions. The decoder is prompted with special tokens: start-of-transcript, a language token, the task (transcribe or translate to English), and whether to predict timestamps. One model does multilingual ASR, translation to English, language identification and voice-activity detection (via a no-speech token). large-v3 (2023) trained on 1M hours weakly labelled plus 4M pseudo-labelled; large-v3-turbo (2024) prunes the decoder from 32 to 4 layers (809M parameters total) for much faster decoding with a small quality loss.

> [!DEF] Word error rate (WER)
> The standard speech-recognition metric: the minimum number of word substitutions, deletions and insertions needed to turn the model's transcript into the reference, divided by the number of words in the reference.
> *Example:* reference "the cat sat on the mat", output "the cat sit on mat": 1 substitution + 1 deletion over 6 words = 33%.

**Word error rate:**

$$
\text{WER} = \frac{S + D + I}{N}
$$

\( S, D, I \) are the substitutions, deletions and insertions in the minimum edit-distance alignment, \( N \) the number of reference words. WER can exceed 100% because of insertions.

## Worked example

**Frames.** 16 kHz audio, 25 ms window = 400 samples, 10 ms hop = 160 samples: 100 frames per second, \( 400/2 + 1 = 201 \) frequency bins of 40 Hz. A 440 Hz tone peaks at bin 11 (440 Hz exactly). 30 seconds give 3,000 frames; Whisper's stride-2 convolution halves them to 1,500.

**WER.** Reference "the cat sat on the mat" (6 words), hypothesis "the cat sit on mat": one substitution (sat→sit), one deletion (the). WER \( = 2/6 = 33\% \).

**CTC alignments.** For target "ab" in 4 frames over {-, a, b} there are exactly 15 valid paths (e.g. "aabb", "-a-b", "ab--", "a-bb"). The forward algorithm sums them without enumerating, and the TRY below checks it against brute force.

> [!TRY]
> Build a spectrogram and a Mel filterbank, collapse CTC paths, and verify the CTC forward algorithm against brute-force enumeration (NumPy).
>
> ```python
> import numpy as np, itertools
>
> sr = 16000
> t = np.arange(sr) / sr                                         # 1 second of audio
> x = np.where(t < 0.5, np.sin(2 * np.pi * 440 * t), np.sin(2 * np.pi * 1000 * t))   # 440 Hz then 1 kHz
>
> def stft_mag(x, n_fft=400, hop=160):                           # 25 ms window, 10 ms hop at 16 kHz
>     win = np.hanning(n_fft)
>     frames = np.stack([x[i:i + n_fft] * win for i in range(0, len(x) - n_fft + 1, hop)])   # (T, n_fft)
>     return np.abs(np.fft.rfft(frames, axis=1))                 # (T, n_fft // 2 + 1)
>
> S = stft_mag(x)
> freqs = np.fft.rfftfreq(400, 1 / sr)                           # bin spacing = 16000 / 400 = 40 Hz
> print("spectrogram (frames, bins):", S.shape)
> print("peak frame 10:", freqs[S[10].argmax()], "Hz | peak frame 80:", freqs[S[80].argmax()], "Hz")
>
> def hz_to_mel(f): return 2595 * np.log10(1 + f / 700)
> def mel_to_hz(m): return 700 * (10 ** (m / 2595) - 1)
> def mel_filterbank(n_mels=80, n_fft=400, sr=16000):
>     pts = mel_to_hz(np.linspace(0, hz_to_mel(sr / 2), n_mels + 2))   # equally spaced in mel
>     bins = np.floor((n_fft + 1) * pts / sr).astype(int)
>     fb = np.zeros((n_mels, n_fft // 2 + 1))
>     for m in range(1, n_mels + 1):
>         l, c, r = bins[m - 1], bins[m], bins[m + 1]
>         fb[m - 1, l:c] = (np.arange(l, c) - l) / max(c - l, 1)       # rising edge of the triangle
>         fb[m - 1, c:r] = (r - np.arange(c, r)) / max(r - c, 1)       # falling edge
>     return fb
> logmel = np.log10(np.maximum(S ** 2 @ mel_filterbank().T, 1e-10))   # (T, 80)
> print("log-Mel (frames, mels):", logmel.shape)
>
> def ctc_collapse(path, blank="-"):
>     out, prev = [], None
>     for ch in path:
>         if ch != prev and ch != blank:
>             out.append(ch)
>         prev = ch
>     return "".join(out)
> print(ctc_collapse("hh-e-ll-lloo"), ctc_collapse("hel-lo"), ctc_collapse("hello"))   # hello hello helo
>
> V = ["-", "a", "b"]
> rng = np.random.default_rng(4)
> probs = rng.dirichlet(np.ones(len(V)), size=4)                 # (T=4, V) per-frame softmax outputs
> target = "ab"
> brute = sum(np.prod([probs[t, V.index(c)] for t, c in enumerate(p)])
>             for p in itertools.product(V, repeat=4) if ctc_collapse(p) == target)
>
> def ctc_forward(probs, target):
>     ext = ["-"] + [c for ch in target for c in (ch, "-")]       # "-a-b-": blanks between and around
>     T, S_ = len(probs), len(ext)
>     alpha = np.zeros((T, S_))
>     alpha[0, 0] = probs[0, V.index(ext[0])]
>     alpha[0, 1] = probs[0, V.index(ext[1])]
>     for t in range(1, T):
>         for s in range(S_):
>             a = alpha[t - 1, s] + (alpha[t - 1, s - 1] if s >= 1 else 0.0)
>             if s >= 2 and ext[s] != "-" and ext[s] != ext[s - 2]:
>                 a += alpha[t - 1, s - 2]                       # skip a blank between different labels
>             alpha[t, s] = a * probs[t, V.index(ext[s])]
>     return alpha[-1, -1] + alpha[-1, -2]                       # end on final blank or final label
> print("P(ab|x): brute", round(brute, 6), "| forward", round(ctc_forward(probs, target), 6))
> print("valid alignments:", sum(1 for p in itertools.product(V, repeat=4) if ctc_collapse(p) == target))
> ```

## In code

```python
import torch, torch.nn as nn

wave = torch.randn(2, 16000)                                   # (B, samples): 1 s at 16 kHz
spec = torch.stft(wave, n_fft=400, hop_length=160, window=torch.hann_window(400), return_complex=True)
power = spec.abs() ** 2                                        # (B, 201, 101) freq bins x frames
# Mel version: torchaudio.transforms.MelSpectrogram(16000, n_fft=400, hop_length=160, n_mels=80)(wave)

class TinyCTC(nn.Module):
    def __init__(self, n_freq=201, d=128, vocab=29):          # blank (id 0) + 26 letters + space + '
        super().__init__()
        self.rnn = nn.GRU(n_freq, d, batch_first=True, bidirectional=True)
        self.out = nn.Linear(2 * d, vocab)
    def forward(self, feats):                                  # (B, T, n_freq)
        h, _ = self.rnn(feats)                                 # (B, T, 2d)
        return self.out(h).log_softmax(-1)                     # (B, T, vocab): CTCLoss needs log-probs

model = TinyCTC()
feats = torch.log(power + 1e-10).transpose(1, 2)               # (B, T, 201) log-power features
log_probs = model(feats).transpose(0, 1)                       # (T, B, vocab): CTCLoss layout
targets = torch.randint(1, 29, (2, 12))                        # label ids; never the blank id
input_lengths = torch.full((2,), log_probs.shape[0], dtype=torch.long)
target_lengths = torch.tensor([12, 9])                         # second utterance uses 9 of its 12 slots
loss = nn.CTCLoss(blank=0, zero_infinity=True)(log_probs, targets, input_lengths, target_lengths)
loss.backward()

def greedy_decode(lp):                                         # lp: (T, vocab) for one utterance
    out, prev = [], None
    for i in lp.argmax(-1).tolist():
        if i != prev and i != 0:                               # merge repeats, drop blanks
            out.append(i)
        prev = i
    return out

# Whisper (pip install openai-whisper): whisper.load_model("turbo").transcribe("talk.mp3")["text"]
```

> [!KEY]
> Speech recognition = a good audio representation (log-Mel + encoder, or self-supervised wav2vec/HuBERT) + an answer to alignment (CTC's sum over blank-padded paths, RNN-T, or an attention decoder like Whisper's).

> [!PITFALL]
> CTC needs enough frames: \( T \ge |y| + \) (number of adjacent repeated labels), because repeats need a blank between them. Over-aggressive downsampling makes long transcripts impossible and the loss infinite (hence `zero_infinity=True`). Also pass log-softmax outputs, not raw logits.

> [!PITFALL]
> Sample-rate mismatches silently destroy accuracy: a model trained at 16 kHz fed 44.1 kHz audio sees every frequency shifted. Resample first. And Whisper, being a language model over text, can **hallucinate** fluent text on silence or music; use voice-activity detection and check the no-speech probability.

> [!DEEP] Beyond recognition: audio tokens and speech-native LLMs
> **Encoders.** Conformer (Gulati et al., 2020) interleaves convolution (local patterns) with self-attention (global context) and became the standard ASR encoder. Audio Spectrogram Transformer (Gong et al., 2021) treats the log-Mel image as ViT patches for sound classification (AudioSet).
>
> **Streaming.** Bidirectional encoders and Whisper's 30-second windows need future context. On-device dictation uses RNN-T with limited look-ahead or chunked attention, trading a little accuracy for latency of a few hundred milliseconds.
>
> **Neural audio codecs.** SoundStream (Zeghidour et al., 2021) and EnCodec (Défossez et al., 2022) compress audio into discrete tokens with **residual vector quantisation**: a stack of codebooks where each quantises the residual error of the previous one. At 24 kHz, a few codebooks at 75 frames/s give good quality at a few kbps.
>
> **Audio as language.** Once audio is tokens, next-token prediction applies: AudioLM (Borsos et al., 2022) combined semantic tokens (from w2v-BERT) with acoustic codec tokens; VALL-E (Wang et al., 2023) did zero-shot TTS from a 3-second voice prompt. Full-duplex speech models such as Moshi (Kyutai, 2024) model user and assistant audio streams simultaneously so they can listen while speaking; GPT-4o (2024) brought native audio input and output to a frontier assistant.
>
> **Evaluation subtleties.** WER depends heavily on text normalisation (casing, punctuation, numbers "twenty one" vs "21"); Whisper's paper ships its own normaliser for this reason. For TTS, metrics include intelligibility (WER of an ASR model on the output), speaker similarity (embedding cosine) and human MOS ratings.

> [!REMEMBER]
> - Waveform → STFT (25 ms / 10 ms) → Mel filterbank → log = the standard 80 × 100/s input "image".
> - CTC: per-frame softmax with blank; collapse = merge repeats then drop blanks; loss sums all alignments by dynamic programming; assumes frame independence.
> - Whisper: 680k hours weak supervision, 30 s log-Mel chunks, encoder–decoder with task tokens; turbo = 4-layer decoder.

### Check yourself
- Why use a log-Mel spectrogram instead of raw samples? :: It exposes frequency content over time, matches human pitch and loudness perception, compresses dynamic range and cuts the data rate from 16,000 to ~8,000 numbers per second in a structured 2-D layout.
- What two jobs does the CTC blank do? :: It lets the model output "nothing" on frames between characters, and it separates genuine repeated characters (l-l) that would otherwise merge.
- What is CTC's key independence assumption and how is it addressed? :: Output tokens are conditionally independent across frames given the audio; addressed with external LM beam search, RNN-T's prediction network, or attention decoders.
- How does Whisper know whether to transcribe or translate? :: Special decoder prompt tokens specify the language and the task (transcribe or translate) and whether to emit timestamps.
- Compute WER: reference 4 words, hypothesis has 1 substitution and 2 insertions. :: (1 + 0 + 2) / 4 = 75%.

### Flashcards
- STFT settings for speech :: 16 kHz, 25 ms Hann window (400 samples), 10 ms hop (160): 100 frames/s, 201 bins of 40 Hz.
- Mel scale :: mel(f) = 2595·log10(1 + f/700); linear-ish below 1 kHz, logarithmic above.
- CTC (Graves 2006) :: −log Σ over blank-augmented paths collapsing to y of Π_t p_t(π_t); computed by forward DP in O(T·|y|).
- CTC collapse rule :: Merge consecutive repeats first, then remove blanks ("ll-l" → "ll").
- RNN-T :: Transducer adding a prediction network over previous outputs to CTC-style alignment; standard for streaming ASR.
- wav2vec 2.0 (2020) :: Masked contrastive SSL over quantised latent speech; 10 min of labels → 4.8/8.2 WER LibriSpeech.
- Whisper (2022) :: Encoder–decoder Transformer, 680k h weak labels, 30 s log-Mel chunks → 1500 encoder positions, multitask via prompt tokens.
- WER :: (substitutions + deletions + insertions) / reference words; can exceed 100%.

# Video understanding basics
<!-- mins: 16 | tags: video, action-recognition, 3d-conv, i3d, slowfast, timesformer, videomae -->

> [!TLDR]
> A video is a stack of images plus **motion**, and most of its pixels are redundant from frame to frame. Video models evolved from per-frame CNNs with pooling, to two-stream networks with optical flow (2014), to 3-D convolutions inflated from ImageNet weights (I3D, 2017), to factorised designs (R(2+1)D, SlowFast), to video Transformers with **divided space-time attention** or tubelet tokens (TimeSformer, ViViT, 2021), and now to masked or predictive self-supervised pre-training (VideoMAE, V-JEPA). The central engineering problem is cost: tokens grow with time × space.

> [!DEF] Action recognition
> The basic video-understanding task: assign a label describing the human action or event to a whole video clip.
> *Example:* labelling a 10-second clip "playing guitar" or "pushing something from left to right".

> [!DEF] Optical flow
> A per-pixel field of 2-D motion vectors describing how each point in one video frame appears to move to reach the next frame.
> *Example:* for a car driving right, the flow vectors on the car's pixels point right while the parked background has near-zero flow.

> [!DEF] 3-D convolution
> A convolution whose kernel spans time as well as height and width, so each output depends on a small block of neighbouring pixels across several consecutive frames, letting it detect motion patterns directly.
> *Example:* a 3×3×3 kernel looks at a 3×3 pixel patch in each of 3 consecutive frames.

> [!DEF] Divided space-time attention
> A factorised attention scheme for video Transformers: each layer first lets every patch attend to the patches at the same location in the other frames (time), then to the other patches in its own frame (space), instead of attending to all patches of all frames at once.
> *Example:* for 8 frames of 196 patches, each token attends to 8 + 196 tokens instead of 1,568.

## The problem

Ten seconds at 30 fps and 224×224 is \( 300 \times 224 \times 224 \times 3 \approx 45 \) million numbers. Labels are expensive and sparse (one action label per clip), and many tasks need **temporal reasoning**: "pushing something left to right" and "pushing it right to left" have identical frames in a different order.

At the same time, many benchmarks can be solved from a single frame: a swimming pool implies "swimming". A good video model must exploit motion when it matters without paying full price for redundant frames.

## The intuition

```diagram
{"type":"compare","title":"Four ways to add time to an image model","cols":[
 {"title":"Frames + pooling","points":["2-D CNN per frame (TSN 2016)","Average the predictions","Cheap, strong on scene-biased data","Blind to order"],"verdict":"Baseline"},
 {"title":"Two-stream","points":["RGB net + optical-flow net (2014)","Flow = explicit motion","Late fusion of scores","Flow is costly to compute"],"verdict":"Motion as input"},
 {"title":"3-D / (2+1)-D conv","points":["Kernels span t × h × w","I3D inflates ImageNet weights","SlowFast: two frame rates","Local in time"],"verdict":"Motion learned","hl":true},
 {"title":"Video Transformer","points":["Patch or tubelet tokens","Divided time/space attention","Global in time","Data hungry; MAE/JEPA pre-training"],"verdict":"Scales best"}]}
```

> [!ANALOGY]
> A flipbook. Looking at one page tells you the setting (a kitchen). Flipping a few pages tells you the action (chopping). Reading every page at full resolution is wasteful; skimming many pages roughly while studying a few closely is what SlowFast and sparse sampling do.

## How it works

**Sparse sampling.** Temporal Segment Networks (Wang et al., 2016) split a video into \( K \) equal segments and sample one frame (or short snippet) from each, then average the per-segment predictions. Cheap, covers the whole video, and remains the standard input pipeline.

**Two-stream** (Simonyan and Zisserman, 2014): one CNN on an RGB frame, another on a stack of 10 optical-flow fields (per-pixel motion vectors between consecutive frames), fused at the end. Flow made motion explicit and gave large gains, at the cost of computing flow offline.

> [!DEF] Kernel inflation
> A way to initialise a 3-D video network from a pretrained 2-D image network: copy each 2-D kernel across the \( k_t \) time steps of the 3-D kernel and divide by \( k_t \), so a video of one repeated frame produces exactly the image network's activations.
> *Example:* I3D turns ImageNet-trained Inception 3×3 kernels into 3×3×3 kernels this way.

**3-D convolution** (C3D, Tran et al., 2015) slides a kernel over time as well as space:

$$
y(t, h, w) = \sum_{\tau, i, j} K(\tau, i, j)\; x(t + \tau,\, h + i,\, w + j)
$$

\( K \) is a \( k_t \times k_h \times k_w \) kernel (channels omitted). **I3D** (Carreira and Zisserman, "Quo Vadis, Action Recognition?", 2017) bootstraps from ImageNet by **inflating** every 2-D kernel into 3-D:

$$
K_{3D}(\tau, i, j) = \frac{1}{k_t} K_{2D}(i, j)
$$

so on a "boring video" (one frame repeated) the 3-D network produces exactly the 2-D network's activations. The same paper introduced Kinetics-400 (400 human-action classes, about 240k ten-second clips).

**Factorising.** R(2+1)D (Tran et al., 2018) splits a \( t \times d \times d \) kernel into a \( 1 \times d \times d \) spatial conv then a \( t \times 1 \times 1 \) temporal conv, with an extra nonlinearity between them and the same parameter count. **SlowFast** (Feichtenhofer et al., 2019) runs a Slow pathway (few frames, many channels: semantics) and a Fast pathway (\( \alpha = 8 \times \) more frames, \( \beta = 1/8 \) the channels: motion) with lateral connections; the Fast path costs only about 20% of the compute. **TSM** (Lin, Gan, Han, 2019) gets temporal mixing for free by shifting a fraction of channels one frame forward or backward inside a 2-D CNN.

**Video Transformers.** Split each of \( F \) frames into \( N \) patches. Joint attention over all \( FN \) tokens costs \( O((FN)^2) \). **TimeSformer** (Bertasius, Wang, Torresani, 2021) uses **divided space-time attention**: each block first attends over the same patch position across the \( F \) frames, then over the \( N \) patches within a frame:

$$
\text{cost}_{\text{joint}} \propto (FN)^2, \qquad \text{cost}_{\text{divided}} \propto FN\,(F + N)
$$

> [!DEF] Tubelet
> A small spatio-temporal block of a video (a patch extended over a few consecutive frames) that is flattened and embedded as one token, so each token already contains short-range motion.
> *Example:* a 2×16×16 tubelet covers a 16×16-pixel patch in 2 consecutive frames.

**ViViT** (Arnab et al., 2021) instead embeds **tubelets** (for example \( 2 \times 16 \times 16 \) voxels) so each token already spans time, and also explored factorised encoders.

```diagram
{"type":"stack","title":"TimeSformer block (divided attention)","layers":[
 {"label":"x + MLP(LN(x))","sub":"per token","tag":"out"},
 {"label":"Space attention","sub":"N patches of one frame","hl":true},
 {"label":"Time attention","sub":"same patch across F frames","hl":true},
 {"label":"Tokens F × N + [CLS]","sub":"patch + space + time embeddings","tag":"in"}],
 "side":[{"label":"Each with residual + LayerNorm","from":1,"to":2}]}
```

> [!DEF] Tube masking
> A masking pattern for video masked modelling in which the same spatial patches are hidden in every frame, so the model cannot recover a hidden patch simply by copying it from a neighbouring frame.
> *Example:* VideoMAE hides 90% of patch positions across all frames of a clip.

**Self-supervised video.** VideoMAE (Tong et al., 2022) masks 90–95% of tubelets with **tube masking** (the same spatial positions hidden in every frame, so the model cannot copy from a neighbouring frame) and reconstructs pixels; redundancy makes such extreme ratios work and makes pre-training cheap. V-JEPA (Bardes et al., 2024) and V-JEPA 2 (Meta, 2025) predict masked regions in feature space instead of pixels; V-JEPA 2 was pre-trained on over a million hours of video and an action-conditioned variant was used for zero-shot robot planning.

## Worked example

**Token budget.** 8 frames at 224×224 with 16×16 patches: \( N = 196 \) per frame, 1,568 tokens.

- Joint attention: \( 1568^2 = 2{,}458{,}624 \) query–key pairs per head per layer.
- Divided: \( 1568 \times (8 + 196) = 319{,}872 \), about 7.7× fewer.
- Tubelets of \( 2 \times 16 \times 16 \): only 784 tokens, so joint attention costs \( 784^2 = 614{,}656 \), 4× less than per-frame patches.

**Parameter-matched (2+1)D.** For 64 input and 64 output channels, a \( 3\times3\times3 \) kernel has \( 27 \cdot 64 \cdot 64 = 110{,}592 \) weights. Choosing \( M = \lfloor 27 \cdot 64 \cdot 64 / (9 \cdot 64 + 3 \cdot 64) \rfloor = 144 \) intermediate channels gives \( 9\cdot64\cdot144 + 3\cdot144\cdot64 = 110{,}592 \): same budget, twice the nonlinearities.

```diagram
{"type":"bars","title":"Attention pairs per layer, 8 frames × 196 patches","items":[
 {"label":"Joint space-time","value":2458624},
 {"label":"Tubelets 2×16×16, joint","value":614656},
 {"label":"Divided (time + space)","value":319872,"hl":true}],
 "caption":"Factorising attention, or tokenising time, is the difference between feasible and infeasible video Transformers."}
```

> [!TRY]
> Verify I3D inflation on a static video, count attention costs, match (2+1)D parameters, and apply a temporal shift (NumPy).
>
> ```python
> import numpy as np
> rng = np.random.default_rng(5)
>
> def conv2d_valid(x, k):
>     H, W = x.shape; kh, kw = k.shape
>     return np.array([[np.sum(x[i:i + kh, j:j + kw] * k) for j in range(W - kw + 1)] for i in range(H - kh + 1)])
>
> def conv3d_valid(v, k):                                   # v: (T, H, W), k: (kt, kh, kw)
>     kt = k.shape[0]
>     return np.stack([sum(conv2d_valid(v[t + dt], k[dt]) for dt in range(kt)) for t in range(v.shape[0] - kt + 1)])
>
> k2d = rng.normal(size=(3, 3))
> k3d = np.repeat(k2d[None], 3, axis=0) / 3                 # inflate: copy over time, divide by depth
> frame = rng.normal(size=(8, 8))
> video = np.repeat(frame[None], 5, axis=0)                 # (5, 8, 8): a "boring" video
> print("inflated 3-D == 2-D on a static video:", np.allclose(conv3d_valid(video, k3d)[0], conv2d_valid(frame, k2d)))
>
> F, H, W, p = 8, 224, 224, 16
> N = (H // p) * (W // p)                                   # 196 patches per frame
> joint = (F * N) ** 2                                      # every token attends to every token
> divided = F * N * (F + N)                                 # time attention over F, then space over N
> print(f"tokens={F * N}, joint pairs={joint:,}, divided pairs={divided:,}, saving={joint / divided:.1f}x")
> print("2x16x16 tubelet tokens:", (F // 2) * N)
>
> C = 64
> full = 3 * 3 * 3 * C * C
> M = full // (3 * 3 * C + 3 * C)                           # R(2+1)D: choose mid channels to match params
> print("3x3x3 params:", full, "| (2+1)D with M =", M, ":", 3 * 3 * C * M + 3 * M * C)
>
> feat = np.arange(4 * 8).reshape(4, 8).astype(float)       # (T=4, C=8) features of 4 frames
> shifted = feat.copy()                                     # TSM: zero-FLOP temporal mixing
> shifted[1:, 0] = feat[:-1, 0]; shifted[0, 0] = 0          # channel 0 now carries the previous frame
> shifted[:-1, 1] = feat[1:, 1]; shifted[-1, 1] = 0         # channel 1 now carries the next frame
> print(shifted[:, :3])
> ```

## In code

```python
import torch, torch.nn as nn

def sample_frame_indices(n_frames, n_segments=8, train=True):
    edges = torch.linspace(0, n_frames, n_segments + 1)     # TSN: equal segments over the whole video
    if train:
        idx = edges[:-1] + torch.rand(n_segments) * (edges[1:] - edges[:-1])   # random frame per segment
    else:
        idx = (edges[:-1] + edges[1:]) / 2                   # deterministic centre frames at test time
    return idx.long().clamp(max=n_frames - 1)

class Conv2Plus1D(nn.Sequential):
    def __init__(self, c_in, c_out, c_mid):
        super().__init__(
            nn.Conv3d(c_in, c_mid, kernel_size=(1, 3, 3), padding=(0, 1, 1), bias=False),   # space
            nn.BatchNorm3d(c_mid), nn.ReLU(inplace=True),                                   # extra nonlinearity
            nn.Conv3d(c_mid, c_out, kernel_size=(3, 1, 1), padding=(1, 0, 0), bias=False))  # time

video = torch.randn(1, 3, 300, 112, 112)        # (B, C, T, H, W): 10 s at 30 fps
clip = video[:, :, sample_frame_indices(300, 16)]   # (1, 3, 16, 112, 112)
print(Conv2Plus1D(3, 64, 45)(clip).shape)       # (1, 64, 16, 112, 112); 45 = torchvision's stem width
# Pretrained: torchvision.models.video.r2plus1d_18(weights="KINETICS400_V1"), input (B, 3, T, 112, 112)
```

> [!KEY]
> Video = images + time, and time is expensive. Every successful architecture spends compute unevenly: sparse frame sampling, cheap motion paths (SlowFast), factorised kernels or attention, tubelet tokens, or very high masking ratios during pre-training.

> [!PITFALL]
> **Scene bias.** On Kinetics, a single-frame model gets surprisingly close to full video models (Karpathy et al. already saw single-frame models nearly match fusion models on Sports-1M in 2014). To test genuine temporal reasoning use Something-Something v2 (174 fine-grained object-interaction classes) or reverse the frames and see whether predictions change.

> [!PITFALL]
> Reported accuracies usually use **multi-view testing**: for example 10 temporal clips × 3 spatial crops = 30 forward passes per video, averaged. Comparing a 30-view number with a 1-view number, or ignoring the 30× inference cost, is a common mistake. Also, video decoding is often the real bottleneck: decode on GPU or pre-extract frames.

> [!DEEP] Motion, long videos and video in VLMs
> **Optical flow today.** RAFT (Teed and Deng, 2020) computes all-pairs correlation volumes and iteratively refines flow with a recurrent unit; it remains the reference architecture. Two-stream networks have mostly faded because 3-D and attention models learn motion directly, but flow is still used for video editing, stabilisation and as a training signal.
>
> **Tracking and video segmentation.** SAM 2 (2024) adds a streaming **memory bank** of past frame features and predicted masks, attended by the current frame, to track any prompted object through a video. SAM 3 (2025) extends this to all instances of a text-specified concept.
>
> **Long videos.** Hour-long video cannot fit in attention. Strategies: sample few frames and pool tokens (most VLMs use 8–64 frames, each compressed to tens of tokens), token merging or pruning of redundant patches, memory-augmented streaming models, and retrieval over a clip index followed by focused reading.
>
> **Video in VLMs.** Typical recipe: a frozen or lightly tuned image encoder (SigLIP-style) applied per frame, temporal pooling or a small temporal module, and an LLM. The weakness this inherits is the frame-level, scene-biased view: fine motion and precise temporal ordering remain hard, which is exactly what benchmarks of temporal reasoning probe.
>
> **Predictive world models.** The JEPA line argues that predicting in representation space, not pixels, is the right objective for learning physics-like regularities from video, and that such encoders can be conditioned on actions for planning (V-JEPA 2-AC). Pixel-space video generators (diffusion Transformers such as Sora, 2024) are the generative counterpart.

> [!REMEMBER]
> - Sample sparsely (TSN), learn motion with 3-D or (2+1)-D kernels (I3D inflation, SlowFast), or with factorised attention (TimeSformer) and tubelets (ViViT).
> - Divided attention cost \( FN(F+N) \) vs joint \( (FN)^2 \): ~7.7× cheaper at 8 × 196 tokens.
> - Check for scene bias (Something-Something v2) and count multi-view inference cost.

### Check yourself
- Why does I3D divide the inflated kernel by its temporal depth? :: So that on a static (repeated-frame) video the 3-D network reproduces the 2-D ImageNet network's activations exactly, giving a good initialisation.
- What do SlowFast's two pathways specialise in? :: Slow: few frames, many channels, spatial semantics. Fast: α× more frames, β× fewer channels, motion; joined by lateral connections.
- Compute joint vs divided attention pairs for F = 4 frames and N = 100 patches. :: Joint (400)² = 160,000; divided 400 × (4 + 100) = 41,600.
- Why can VideoMAE mask 90–95% of tokens? :: Video is highly redundant across frames; tube masking prevents copying from neighbouring frames, so the task stays hard but feasible.
- How do you test whether a video model uses motion? :: Evaluate on motion-centric data (Something-Something v2) or shuffle/reverse frames and measure the drop.

### Flashcards
- TSN (2016) :: Split video into K segments, sample one frame per segment, average predictions; standard sparse sampling.
- Two-stream (2014) :: Separate CNNs on RGB and stacked optical flow, fused late.
- I3D inflation (2017) :: K3D(τ,i,j) = K2D(i,j)/k_t; reproduces 2-D activations on static video; introduced with Kinetics-400.
- R(2+1)D (2018) :: Factor t×d×d into d×d spatial + t temporal conv with matched params and an extra nonlinearity.
- SlowFast (2019) :: Slow low-frame-rate semantic path + Fast α = 8× frames, β = 1/8 channels motion path (~20% compute).
- Divided space-time attention (TimeSformer 2021) :: Time attention across frames then space attention within frame; cost FN(F+N) vs (FN)².
- VideoMAE (2022) :: 90–95% tube masking of spatio-temporal tubelets with pixel reconstruction.
- Multi-view testing :: Average predictions over e.g. 10 clips × 3 crops; multiplies inference cost.

# 3D vision basics: point clouds, NeRF and Gaussian splatting
<!-- mins: 20 | tags: 3d, nerf, gaussian-splatting, volume-rendering, pointnet, novel-view-synthesis -->

> [!TLDR]
> 3D vision needs a representation of shape and appearance: points, meshes, voxels, a neural function (NeRF), or millions of little 3-D Gaussians (3DGS). **NeRF** (2020) stores a scene in an MLP that maps a 3-D point and view direction to density and colour, and renders pixels by **volume rendering** along camera rays; it is beautiful but slow. **3D Gaussian Splatting** (2023) uses the same rendering equation with explicit Gaussians that are sorted and alpha-blended by a GPU rasteriser, reaching real-time (≥ 30 fps at 1080p) novel-view synthesis.

> [!DEF] Novel view synthesis
> The task of rendering what a scene looks like from a camera position that none of the input photos was taken from, given a set of photos with known camera poses.
> *Example:* from 50 photos taken around a statue, render a smooth fly-around video from new angles.

> [!DEF] Point cloud
> A 3-D shape representation consisting of an unordered set of points, each with \( (x, y, z) \) coordinates and optionally colour or other attributes, with no connections between points.
> *Example:* the output of a car's LiDAR sensor: about 100,000 points per sweep.

> [!DEF] Neural radiance field (NeRF)
> A scene representation in which a neural network maps any 3-D point and viewing direction to a density (how much matter is there) and a colour; images are produced by volume rendering along camera rays, and the network is fit to one scene's photos.
> *Example:* the original NeRF trained for about a day on 100 photos of a toy Lego bulldozer and then rendered it photorealistically from any angle.

> [!DEF] 3D Gaussian splatting (3DGS)
> A scene representation made of millions of explicit 3-D Gaussian "blobs", each with a position, an ellipsoid shape, an opacity and a view-dependent colour, rendered by projecting them onto the screen, sorting by depth and blending; fit to photos by gradient descent and renderable in real time.
> *Example:* a captured room stored as 3 million Gaussians, rendered at over 100 fps on a desktop GPU.

## The problem

Given a few dozen photos of a scene with known camera poses, render it from a viewpoint no camera visited (**novel view synthesis**). The model must get geometry (what is where), occlusion (what hides what) and view-dependent effects (reflections, specular highlights) right, and everything must be differentiable so it can be fit to the photos by gradient descent.

Classic 3-D formats each break something: point clouds have holes, meshes have fixed topology and are hard to optimise from images, and voxel grids cost \( O(n^3) \) memory.

## The intuition

```diagram
{"type":"compare","title":"Ways to represent 3-D","cols":[
 {"title":"Explicit points / mesh / voxels","points":["Points: LiDAR, depth sensors","Meshes: games, CAD","Voxels: n³ memory","PointNet (2017) for recognition"],"verdict":"Direct but rigid"},
 {"title":"Neural field (NeRF)","points":["MLP: (x, y, z, view) → (σ, rgb)","Continuous, compact (~5 MB)","Sample many points per ray","Slow to train and render"],"verdict":"Quality, slow"},
 {"title":"3D Gaussians (3DGS)","points":["Millions of coloured ellipsoids","Same rendering maths as NeRF","Sort + alpha-blend on GPU","Hundreds of MB per scene"],"verdict":"Quality, real-time","hl":true}]}
```

> [!ANALOGY]
> NeRF is fog with colour: shine a torch (a ray) through the room and add up how much coloured fog you pass before the light is used up. Gaussian splatting replaces the fog with millions of tiny translucent coloured paint blobs that you can sort and stack very quickly, like layers of tinted glass.

## How it works

> [!DEF] Structure from motion (SfM)
> A classical geometry pipeline that takes many overlapping photos of a static scene, matches feature points across them, and solves jointly for each photo's camera position and orientation and for the 3-D positions of the matched points.
> *Example:* COLMAP, the standard SfM tool used to prepare NeRF and 3DGS datasets.

**Rays.** A pixel defines a ray \( r(t) = o + t\,d \) from the camera centre \( o \) in direction \( d \). Camera poses usually come from structure-from-motion (COLMAP), which also yields a sparse point cloud.

> [!DEF] Volume rendering
> A way to compute a pixel's colour by marching along its camera ray through a semi-transparent medium and adding up the colour emitted at each point, weighted by that point's density and by how much light survives to it unblocked (the transmittance).
> *Example:* a ray that passes through thin haze and then hits a solid red wall gets mostly red with a little haze colour.

**NeRF** (Mildenhall et al., "NeRF: Representing Scenes as Neural Radiance Fields for View Synthesis", 2020) learns \( F_\theta(x, d) = (c, \sigma) \): colour \( c \) depends on position and view direction, density \( \sigma \) on position only (so geometry is view-consistent). The colour of a ray is

$$
C(r) = \int_{t_n}^{t_f} T(t)\, \sigma(r(t))\, c(r(t), d)\, dt, \qquad T(t) = \exp\!\Big(-\int_{t_n}^{t} \sigma(r(s))\, ds\Big)
$$

\( T(t) \) is **transmittance**, the fraction of light that travels from the camera to depth \( t \) without being absorbed; \( \sigma \) is the probability density of hitting something at that point. With \( S \) samples spaced \( \delta_i \) apart, the integral becomes alpha compositing:

$$
\hat{C}(r) = \sum_{i=1}^{S} T_i\, \alpha_i\, c_i, \qquad \alpha_i = 1 - e^{-\sigma_i \delta_i}, \qquad T_i = \prod_{j<i} (1 - \alpha_j)
$$

Training minimises \( \lVert \hat{C}(r) - C_{\text{photo}}(r) \rVert^2 \) over random rays from all photos. NeRF used a coarse network with 64 samples per ray and a fine one with 128 more placed where the coarse weights were high (**hierarchical sampling**).

> [!DEF] Fourier positional encoding
> A fixed mapping of each input coordinate to sines and cosines at a series of doubling frequencies, applied before an MLP so the network can represent fine, rapidly varying detail that it would otherwise smooth over (its spectral bias toward low frequencies).
> *Example:* NeRF turns each of x, y, z into 20 numbers (\( L = 10 \) frequencies × sin and cos).

**Positional encoding.** A plain MLP on \( (x, y, z) \) produces blurry results because networks learn low frequencies first (spectral bias). NeRF maps each coordinate through sines and cosines:

$$
\gamma(p) = \big(\sin(2^0 \pi p), \cos(2^0 \pi p), \ldots, \sin(2^{L-1} \pi p), \cos(2^{L-1} \pi p)\big)
$$

with \( L = 10 \) for position and \( L = 4 \) for direction, letting the MLP fit sharp detail (Tancik et al., "Fourier Features Let Networks Learn High Frequency Functions", 2020, explains why). Instant-NGP (Müller et al., 2022) replaced most of the MLP with a **multiresolution hash grid** of learned features, cutting training from hours to seconds or minutes.

**3D Gaussian Splatting** (Kerbl, Kopanas, Leimkühler, Drettakis, 2023). The scene is a set of Gaussians, each with a mean \( \mu \), covariance \( \Sigma \), opacity \( o \), and view-dependent colour stored as spherical-harmonic coefficients (degree 3: 48 numbers). The covariance is parameterised so it is always valid:

$$
\Sigma = R\, S\, S^\top R^\top
$$

\( R \) is a rotation (stored as a quaternion) and \( S \) a diagonal scale matrix; any such product is positive semi-definite. To render, each Gaussian is projected to a 2-D ellipse (\( \Sigma' = J W \Sigma W^\top J^\top \), with \( W \) the view transform and \( J \) the Jacobian of the projection), the screen is split into 16×16 tiles, Gaussians are sorted by depth with one GPU radix sort, and each pixel blends them front to back with the same \( \sum_i T_i \alpha_i c_i \) formula, where \( \alpha_i \) is the opacity times the 2-D Gaussian's value at the pixel.

Training starts from the SfM points and runs **adaptive density control**: clone small Gaussians in under-reconstructed regions, split large ones with large positional gradients, and prune near-transparent ones.

```diagram
{"type":"flow","title":"Same equation, two engines","nodes":[
 {"id":"p","label":"Posed photos","sub":"COLMAP poses + points","kind":"store","col":0,"row":0.5},
 {"id":"n","label":"NeRF","sub":"query MLP at ~192 points/ray","col":1,"row":0},
 {"id":"g","label":"3DGS","sub":"project, sort, blend Gaussians","col":1,"row":1,"hl":true},
 {"id":"c","label":"Σ T_i α_i c_i","sub":"alpha compositing","col":2,"row":0.5},
 {"id":"l","label":"Photometric loss","sub":"vs real pixel","col":2,"row":1.5}],
 "edges":[{"from":"p","to":"n"},{"from":"p","to":"g"},{"from":"n","to":"c"},{"from":"g","to":"c"},{"from":"c","to":"l"},{"from":"l","to":"p","label":"gradients","style":"dashed","bend":40}],
 "caption":"NeRF samples a continuous field along rays (slow); 3DGS rasterises explicit primitives (fast). Both are fit by differentiable rendering."}
```

**Point clouds for recognition.** PointNet (Qi et al., 2017) handles an unordered point set by applying the same MLP to every point and aggregating with a symmetric function (max pooling), the same permutation-invariance trick as GNN aggregators; PointNet++ adds local neighbourhood grouping.

## Worked example

One ray, 4 samples spaced \( \delta = 0.5 \), densities \( \sigma = (0, 0.5, 4, 10) \), colours: empty, blue haze, red wall, green object behind.

```diagram
{"type":"array","title":"Volume rendering along one ray","rows":[{"label":"σ","cells":[0,0.5,4,10]}],
 "steps":[
  {"note":"Densities at 4 samples: empty air, thin blue haze, a red wall, a green object behind it."},
  {"rows":[{"label":"σ","cells":[0,0.5,4,10]},{"label":"α","cells":[0,0.221,0.865,0.993]}],"note":"Opacity of each segment: α = 1 − exp(−σ·0.5)."},
  {"rows":[{"label":"σ","cells":[0,0.5,4,10]},{"label":"α","cells":[0,0.221,0.865,0.993]},{"label":"T","cells":[1,1,0.779,0.105]}],"note":"Transmittance: light that survives to each sample = product of (1 − α) in front."},
  {"rows":[{"label":"σ","cells":[0,0.5,4,10]},{"label":"α","cells":[0,0.221,0.865,0.993]},{"label":"T","cells":[1,1,0.779,0.105]},{"label":"w = Tα","cells":[0,0.221,0.673,0.105],"hl":[2]}],"note":"Weights: the red wall contributes 67%, the haze 22%, the hidden green object only 10%."}]}
```

Pixel colour \( = 0.221\,(\text{blue}) + 0.673\,(\text{red}) + 0.105\,(\text{green}) = (0.673, 0.105, 0.221) \) in RGB. The weights sum to 0.999 (an opaque ray). Using sample-centre depths 0.25, 0.75, 1.25, 1.75, the expected depth is \( \sum w_i t_i / \sum w_i = 1.19 \): the wall, as it should be.

> [!TRY]
> Volume rendering, positional encoding, a valid 3DGS covariance and splat compositing (NumPy).
>
> ```python
> import numpy as np
>
> def render_ray(sigma, color, delta):
>     alpha = 1 - np.exp(-sigma * delta)                        # opacity of each ray segment
>     T = np.cumprod(np.concatenate([[1.0], 1 - alpha[:-1]]))   # transmittance: light surviving to segment i
>     w = T * alpha                                             # how much each segment contributes
>     return w, (w[:, None] * color).sum(0), w.sum()
>
> sigma = np.array([0.0, 0.5, 4.0, 10.0])                       # density at 4 samples along the ray
> color = np.array([[0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]], float)   # empty, blue haze, red wall, green
> delta = np.full(4, 0.5)                                       # spacing between samples
> w, rgb, opacity = render_ray(sigma, color, delta)
> print("alpha:", (1 - np.exp(-sigma * delta)).round(4))
> print("weights:", w.round(4), "| pixel RGB:", rgb.round(3), "| opacity:", round(opacity, 4))
> print("expected depth:", round((w * (np.arange(4) * 0.5 + 0.25)).sum() / w.sum(), 3))
>
> def posenc(p, L=4):                                           # gamma(p) from NeRF
>     freqs = (2.0 ** np.arange(L)) * np.pi                     # pi, 2pi, 4pi, 8pi
>     ang = p[..., None] * freqs                                # (..., 3, L)
>     return np.concatenate([np.sin(ang), np.cos(ang)], -1).reshape(*p.shape[:-1], -1)
> print("posenc of one 3-D point, L=4:", posenc(np.array([[0.1, 0.2, 0.3]])).shape)   # (1, 24)
>
> def rot_z(th):
>     c, s = np.cos(th), np.sin(th); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
> S = np.diag([0.5, 0.1, 0.1]); R = rot_z(np.pi / 4)
> Sigma = R @ S @ S.T @ R.T                                     # 3DGS parameterises covariance as R S S^T R^T
> print("covariance eigenvalues (always >= 0):", np.linalg.eigvalsh(Sigma).round(4))
>
> alphas = np.array([0.3, 0.6, 0.9]); cols = np.eye(3)          # three depth-sorted splats: red, green, blue
> T, out = 1.0, np.zeros(3)
> for a, c in zip(alphas, cols):                                # front-to-back compositing
>     out += T * a * c; T *= 1 - a
> print("splat pixel:", out.round(3), "| leftover transmittance:", round(T, 3))
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F

def posenc(x, L):                                  # x: (..., 3) -> (..., 3 + 6L)
    freqs = (2.0 ** torch.arange(L, device=x.device)) * torch.pi
    ang = x[..., None] * freqs                     # (..., 3, L)
    return torch.cat([x, ang.sin().flatten(-2), ang.cos().flatten(-2)], -1)

class TinyNeRF(nn.Module):
    def __init__(self, L_x=10, L_d=4, W=128):
        super().__init__()
        self.L_x, self.L_d = L_x, L_d
        self.trunk = nn.Sequential(nn.Linear(3 + 6 * L_x, W), nn.ReLU(), nn.Linear(W, W), nn.ReLU())
        self.sigma = nn.Linear(W, 1)               # density: position only -> consistent geometry
        self.rgb = nn.Sequential(nn.Linear(W + 3 + 6 * L_d, W // 2), nn.ReLU(), nn.Linear(W // 2, 3), nn.Sigmoid())
    def forward(self, x, d):                       # x, d: (R, S, 3)
        h = self.trunk(posenc(x, self.L_x))        # (R, S, W)
        sigma = F.relu(self.sigma(h)).squeeze(-1)  # (R, S) non-negative density
        rgb = self.rgb(torch.cat([h, posenc(d, self.L_d)], -1))   # (R, S, 3) view-dependent colour
        return sigma, rgb

def render(model, rays_o, rays_d, near=2.0, far=6.0, S=64):      # rays: (R, 3)
    t = torch.linspace(near, far, S).expand(rays_o.shape[0], S)   # (R, S)
    t = t + torch.rand_like(t) * (far - near) / S                 # stratified jitter: no fixed grid aliasing
    x = rays_o[:, None] + t[..., None] * rays_d[:, None]          # (R, S, 3) sample points
    sigma, rgb = model(x, rays_d[:, None].expand_as(x))
    delta = torch.cat([t[:, 1:] - t[:, :-1], torch.full_like(t[:, :1], 1e10)], -1)
    alpha = 1 - torch.exp(-sigma * delta)                         # (R, S)
    T = torch.cumprod(torch.cat([torch.ones_like(alpha[:, :1]), 1 - alpha + 1e-10], -1), -1)[:, :-1]
    w = T * alpha                                                 # (R, S) rendering weights
    return (w[..., None] * rgb).sum(1), (w * t).sum(1)           # colour (R, 3), depth (R,)

model = TinyNeRF()
rays_o, rays_d = torch.zeros(1024, 3), F.normalize(torch.randn(1024, 3), dim=-1)
color, depth = render(model, rays_o, rays_d)
loss = ((color - torch.rand(1024, 3)) ** 2).mean()               # real code: target pixels of those rays
loss.backward()
# Gaussian splatting in practice: the official graphdeco-inria code, or gsplat / nerfstudio.
```

> [!KEY]
> NeRF and 3DGS share one equation, \( \hat{C} = \sum_i T_i \alpha_i c_i \). NeRF evaluates a neural field at sampled points along each ray; 3DGS rasterises explicit Gaussians. Explicit + sorted + rasterised is why 3DGS is orders of magnitude faster to render.

> [!PITFALL]
> Both methods trust the camera poses. Bad COLMAP poses, moving objects, changing lighting or motion blur produce "floaters" (semi-transparent junk in mid-air) and blur. Capture with overlap, fixed exposure and a static scene, or use variants that model transients and refine poses.

> [!PITFALL]
> Per-scene optimisation is not learning in the usual sense: a vanilla NeRF or 3DGS model memorises one scene and generalises to no other. Generalisation across scenes needs feed-forward models (see Deep).

> [!DEEP] Anti-aliasing, feed-forward 3D and generation
> **Aliasing.** NeRF samples infinitesimal points, so rendering at a different resolution or distance aliases. Mip-NeRF (Barron et al., 2021) integrates positional encoding over a cone frustum (integrated positional encoding); Zip-NeRF (2023) combines that with hash grids. 3DGS has an analogous problem when zooming; Mip-Splatting (2024) adds 3-D smoothing and 2-D mip filters.
>
> **Why the covariance factorisation.** Optimising \( \Sigma \) directly by gradient descent can leave the positive semi-definite cone and produce invalid Gaussians; \( R S S^\top R^\top \) is valid by construction. Projection uses the EWA-splatting approximation (Zwicker et al., 2001): a local affine approximation of the perspective projection, which is why very large Gaussians near the camera are culled.
>
> **Feed-forward reconstruction.** DUSt3R (Wang et al., 2024) regresses dense 3-D point maps for an image pair with a Transformer and no known poses; MASt3R adds matching. VGGT (Wang et al., CVPR 2025 best paper) takes one to hundreds of views and predicts cameras, depth maps, point maps and tracks in a single forward pass, replacing much of the classical SfM pipeline. Feed-forward Gaussian predictors (pixelSplat, MVSplat, 2024) output splats directly from a few images.
>
> **Generation.** DreamFusion (Poole et al., 2022) optimised a NeRF so that its renderings score well under a 2-D text-to-image diffusion model (score distillation sampling). Later work generates multi-view images first and reconstructs, or generates Gaussians or meshes directly.
>
> **Engineering realities of 3DGS.** A scene can hold millions of Gaussians at 59 floats each (3 position, 3 scale, 4 rotation, 1 opacity, 48 SH), so hundreds of MB; compression via pruning, SH distillation and vector quantisation reduces this by 10–20×. Dynamic scenes add time-dependent deformation (4D Gaussians).

> [!REMEMBER]
> - Volume rendering: \( \hat{C} = \sum_i T_i \alpha_i c_i \), \( \alpha_i = 1 - e^{-\sigma_i \delta_i} \), \( T_i = \prod_{j<i}(1 - \alpha_j) \).
> - NeRF: MLP(γ(x), γ(d)) → (σ, c), positional encoding to beat spectral bias, hierarchical sampling; slow.
> - 3DGS: explicit anisotropic Gaussians (Σ = RSSᵀRᵀ, SH colour, opacity), tile-based sort and blend, adaptive densification; real-time.

### Check yourself
- Why does NeRF make density depend only on position but colour on position and direction? :: Geometry must be the same from every viewpoint; only appearance (reflections, specularities) should change with view direction.
- What is transmittance T_i? :: The fraction of light reaching sample i unoccluded: the product of (1 − α_j) for all samples in front of it.
- Why does NeRF need positional encoding? :: MLPs are biased toward low-frequency functions; mapping coordinates to sinusoids of increasing frequency lets them represent fine detail.
- Why is 3DGS so much faster than NeRF at render time? :: It rasterises explicit primitives: project, tile, radix-sort by depth, alpha-blend, with no neural network evaluations at hundreds of points per ray.
- How does 3DGS keep covariances valid during optimisation? :: It stores a rotation quaternion and per-axis scales and builds Σ = R S Sᵀ Rᵀ, which is always positive semi-definite.

### Flashcards
- NeRF (Mildenhall 2020) :: MLP F(γ(x), γ(d)) → (σ, rgb), volume-rendered along rays, fit per scene to posed photos.
- Discrete volume rendering :: Ĉ = Σ T_i α_i c_i, α_i = 1 − exp(−σ_i δ_i), T_i = Π_{j<i}(1 − α_j).
- NeRF positional encoding :: γ(p) = sin/cos(2^k π p) for k < L; L = 10 for position, 4 for direction.
- Instant-NGP (2022) :: Multiresolution hash-grid features + tiny MLP; NeRF training in seconds to minutes.
- 3D Gaussian Splatting (Kerbl 2023) :: Anisotropic Gaussians with SH colour and opacity, tile-based sorted alpha blending; ≥ 30 fps at 1080p.
- 3DGS covariance :: Σ = R S Sᵀ Rᵀ from a quaternion and scales, guaranteeing positive semi-definiteness.
- Adaptive density control :: Clone small and split large Gaussians where gradients are high; prune transparent ones.
- PointNet (2017) :: Shared per-point MLP + max pooling: a permutation-invariant network for point clouds.

# Efficient models and deployment: MobileNets, quantisation, distillation
<!-- mins: 20 | tags: efficiency, mobilenet, quantization, int8, distillation, pruning, deployment, onnx -->

> [!TLDR]
> Shipping a vision model means meeting a latency, memory and power budget on specific hardware. Three levers: **efficient architectures** (MobileNet's depthwise separable convolutions and inverted residuals, about 8–9× fewer operations than standard convolutions), **compression** (INT8 quantisation with a scale and zero point, pruning, knowledge distillation), and the **runtime** (export to ONNX / TensorRT / Core ML / LiteRT, fused kernels). FLOPs are only a proxy: always measure latency on the target device.

> [!DEF] Depthwise separable convolution
> A cheap replacement for a standard convolution that splits it into two steps: a depthwise convolution that filters each channel spatially on its own, then a 1×1 (pointwise) convolution that mixes channels.
> *Example:* for a 3×3 layer with 128 input and 128 output channels it uses about 8.4× fewer multiply-adds.

> [!DEF] Inverted residual block
> MobileNetV2's building block: a 1×1 convolution expands a thin tensor to many channels (e.g. 6×), a depthwise 3×3 convolution filters it, a 1×1 convolution with no activation projects it back to thin, and a residual connection joins the two thin ends; the reverse of ResNet's wide-thin-wide bottleneck.
> *Example:* 24 channels → 144 → depthwise 3×3 → 24, plus the shortcut.

> [!DEF] Quantisation
> Storing and computing a model's weights and/or activations with low-precision numbers (such as 8-bit integers) instead of 32-bit floats, by mapping each real value to the nearest point on a small grid defined by a scale and a zero point.
> *Example:* INT8 quantisation shrinks ResNet-50 from 102 MB to about 26 MB.

> [!DEF] Pruning
> Removing parts of a trained network that contribute little: individual weights (unstructured pruning, set to zero) or whole channels, filters or attention heads (structured pruning, which makes layers genuinely smaller), usually followed by brief retraining.
> *Example:* dropping the 30% of a layer's filters with the smallest weight norms.

## The problem

A ResNet-50 has 25.6M parameters (102 MB in FP32) and needs about 4 GFLOPs per image. A phone camera pipeline might allow 10 ms and a few tens of MB, shared with everything else, while running on battery. A server running billions of images a day pays for every millisecond in GPU cost.

Bigger, slower models win benchmarks; deployed models must win on **accuracy per millisecond per joule**.

## The intuition

```diagram
{"type":"flow","title":"From trained model to device","nodes":[
 {"id":"t","label":"Trained FP32 model","sub":"PyTorch","col":0,"row":0},
 {"id":"c","label":"Compress","sub":"distil, prune, quantise","col":1,"row":0,"hl":true},
 {"id":"e","label":"Export graph","sub":"ONNX / torch.export","col":2,"row":0},
 {"id":"r","label":"Runtime + compiler","sub":"TensorRT, Core ML, LiteRT, ExecuTorch","col":2,"row":1},
 {"id":"d","label":"Device","sub":"GPU, NPU, DSP, CPU","kind":"external","col":1,"row":1},
 {"id":"m","label":"Measure on device","sub":"p50 / p99 latency, accuracy","col":0,"row":1}],
 "edges":[{"from":"t","to":"c"},{"from":"c","to":"e"},{"from":"e","to":"r","label":"fuse, pick kernels"},{"from":"r","to":"d"},{"from":"d","to":"m"},{"from":"m","to":"c","label":"iterate","style":"dashed"}],
 "caption":"The loop closes on measured latency, not FLOPs: the same model can be fast on one chip and slow on another."}
```

> [!ANALOGY]
> Packing for a hand-luggage-only flight. Choose lighter clothes (efficient architecture), roll them tightly (quantisation), leave out what you will not wear (pruning), and borrow a friend's notes instead of the textbook (distillation). Then actually weigh the bag at the airport (measure on device), because the airline's scale is the only one that counts.

## How it works

**Depthwise separable convolution** (MobileNetV1, Howard et al., 2017). A standard \( k \times k \) convolution from \( C_{in} \) to \( C_{out} \) channels on an \( H \times W \) map mixes space and channels at once. Split it into a **depthwise** \( k \times k \) conv (one filter per channel, spatial only) and a **pointwise** \( 1 \times 1 \) conv (channel mixing only):

$$
\frac{\text{separable}}{\text{standard}} = \frac{HW k^2 C_{in} + HW C_{in} C_{out}}{HW k^2 C_{in} C_{out}} = \frac{1}{C_{out}} + \frac{1}{k^2}
$$

For \( k = 3 \) that is roughly 8–9× fewer multiply-adds. Width (\( \alpha \)) and resolution (\( \rho \)) multipliers then trade accuracy for cost smoothly.

**Inverted residual with linear bottleneck** (MobileNetV2, Sandler et al., 2018). Expand a thin tensor 6× with a 1×1 conv, filter it with a cheap depthwise 3×3, project back to thin with a 1×1 conv **without** a nonlinearity, and add a residual between the thin ends. ReLU on a low-dimensional tensor destroys information, so the projection stays linear.

```diagram
{"type":"stack","title":"MobileNetV2 inverted residual block","layers":[
 {"label":"x + block(x)","sub":"residual on thin tensors","tag":"out"},
 {"label":"1×1 conv project 6C → C, BN","sub":"linear: no ReLU","hl":true},
 {"label":"3×3 depthwise conv, BN, ReLU6","sub":"spatial, per channel"},
 {"label":"1×1 conv expand C → 6C, BN, ReLU6","sub":"cheap channel mixing"},
 {"label":"x: H × W × C","sub":"thin","tag":"in"}],
 "side":[{"label":"wide middle","from":1,"to":3}]}
```

MobileNetV3 (2019) added squeeze-and-excitation, the h-swish activation \( x \cdot \operatorname{ReLU6}(x+3)/6 \) and hardware-aware architecture search. MobileNetV4 (Qin et al., 2024) introduced the Universal Inverted Bottleneck and a mobile-optimised attention block, searched to be near Pareto-optimal across CPUs, DSPs, GPUs and NPUs at once.

**Quantisation.** Represent real values with 8-bit integers using an affine map (Jacob et al., "Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference", 2018):

$$
r = s\,(q - z), \qquad q = \operatorname{clip}\big(\operatorname{round}(r/s) + z,\; q_{\min},\, q_{\max}\big)
$$

\( r \) is the real value, \( q \) the integer, \( s \) the scale (step size) and \( z \) the zero point, chosen so that real 0 maps exactly to an integer (padding and ReLU zeros stay exact). For a range \( [r_{\min}, r_{\max}] \) and INT8 \( [-128, 127] \): \( s = (r_{\max} - r_{\min})/255 \), \( z = \operatorname{round}(-128 - r_{\min}/s) \). Weights usually use **symmetric** (\( z = 0 \)) **per-channel** scales; activations use per-tensor scales found by calibration.

A matrix product then runs in integers with 32-bit accumulation and one rescale at the end: \( y \approx s_x s_w \sum_k q_{x,k}\, q_{w,k} \). INT8 cuts memory 4× versus FP32 and uses much faster integer units.

> [!DEF] Post-training quantisation (PTQ)
> Quantising an already-trained model without further training: weight scales are computed directly from the weights, and activation scales from a small calibration set of sample inputs.
> *Example:* run 500 sample images through a ResNet to record activation ranges, then convert it to INT8 in minutes.

> [!DEF] Quantisation-aware training (QAT)
> Training or fine-tuning a model with simulated quantisation in the forward pass (values are rounded to the low-precision grid) so the weights learn to tolerate rounding error; the gradient treats rounding as if it were the identity (the straight-through estimator).
> *Example:* a few epochs of QAT recover most of the accuracy a MobileNet lost under PTQ.

```diagram
{"type":"compare","title":"Two ways to quantise","cols":[
 {"title":"Post-training (PTQ)","points":["Take the trained FP32 model","Calibrate ranges on ~100–1000 samples","Minutes, no training pipeline","Per-channel INT8 usually within ~1–2% on CNNs"],"verdict":"Try first","hl":true},
 {"title":"Quantisation-aware training (QAT)","points":["Insert fake-quant (round in forward)","Straight-through estimator in backward","Model learns to tolerate rounding","Needed for INT4, tiny models, depthwise-heavy nets"],"verdict":"When PTQ loses too much"}]}
```

**Pruning.** Remove weights (unstructured: individual zeros, needs sparse kernels to help) or whole channels and heads (structured: directly smaller dense layers). NVIDIA's 2:4 pattern (2 zeros in every 4 weights) gets hardware speed-up on Ampere-and-later GPUs.

**Knowledge distillation** (Hinton, Vinyals, Dean, "Distilling the Knowledge in a Neural Network", 2015). Train a small student on the teacher's softened probabilities:

$$
\mathcal{L} = (1 - \lambda)\, \operatorname{CE}(y, p_s) + \lambda\, T^2\, \operatorname{KL}\big(p_t^{(T)} \,\Vert\, p_s^{(T)}\big)
$$

\( p^{(T)} = \operatorname{softmax}(z/T) \) at temperature \( T \) (2–8), \( p_t \) the teacher, \( p_s \) the student, \( \lambda \) a mixing weight. The soft targets carry "dark knowledge": which wrong classes are almost right. The \( T^2 \) keeps the gradient scale independent of \( T \).

## Worked example

**Operations.** On a 56×56 map with 128 → 128 channels and \( k = 3 \): standard conv \( = 56 \cdot 56 \cdot 9 \cdot 128 \cdot 128 = 462 \)M multiply-adds. Separable \( = 56 \cdot 56 \cdot 9 \cdot 128 + 56 \cdot 56 \cdot 128 \cdot 128 = 3.6\text{M} + 51.4\text{M} = 55 \)M. Ratio 8.4×, matching \( 1/(1/128 + 1/9) \). Note that 93% of the remaining cost is the 1×1 conv.

**Quantising** \( r \in [-1.2, 2.3] \) to INT8: \( s = 3.5/255 = 0.013725 \), \( z = \operatorname{round}(-128 + 1.2/0.013725) = \operatorname{round}(-40.57) = -41 \).

- \( r = 0.5 \): \( q = \operatorname{round}(36.43) - 41 = -5 \); dequantised \( 0.013725 \times 36 = 0.4941 \) (error 0.006, under half a step).
- \( r = 0 \): \( q = -41 \), dequantised exactly 0.
- \( r = -1.2 \to -128 \) and \( r = 2.3 \to 127 \): the ends of the range.

**Memory.** ResNet-50: 25.6M parameters × 4 bytes = 102 MB in FP32, 25.6 MB in INT8.

> [!TRY]
> Count separable-conv savings, quantise and dequantise, run an integer matmul, see why per-channel scales matter, and compute a distillation loss (NumPy).
>
> ```python
> import numpy as np
> rng = np.random.default_rng(6)
>
> H = W = 56; Cin = Cout = 128; k = 3
> standard = H * W * k * k * Cin * Cout
> separable = H * W * k * k * Cin + H * W * Cin * Cout             # depthwise + pointwise
> print(f"standard {standard / 1e6:.0f}M MACs | separable {separable / 1e6:.1f}M MACs | {standard / separable:.1f}x fewer")
>
> def quant_params(x_min, x_max, qmin=-128, qmax=127):
>     x_min, x_max = min(x_min, 0.0), max(x_max, 0.0)              # 0.0 must be exactly representable
>     scale = (x_max - x_min) / (qmax - qmin)
>     zero_point = int(round(qmin - x_min / scale))
>     return scale, zero_point
> def quantize(x, s, zp): return np.clip(np.round(x / s) + zp, -128, 127).astype(np.int8)
> def dequantize(q, s, zp): return s * (q.astype(np.int32) - zp)
>
> x = np.array([-1.2, 0.0, 0.5, 2.3])
> s, zp = quant_params(x.min(), x.max())
> q = quantize(x, s, zp)
> print("scale", round(s, 6), "| zero_point", zp, "| q", q, "| dequant", dequantize(q, s, zp).round(4))
>
> Wf = rng.normal(0, 0.05, size=(64, 32)); Xf = rng.normal(0, 1, size=(8, 64))
> sw, sx = np.abs(Wf).max() / 127, np.abs(Xf).max() / 127       # symmetric scales (zero_point = 0)
> Wq, Xq = np.round(Wf / sw).astype(np.int8), np.round(Xf / sx).astype(np.int8)
> acc = Xq.astype(np.int32) @ Wq.astype(np.int32)                 # (8, 32) INT32 accumulator
> Y = acc * (sx * sw)                                             # rescale once at the end
> print("INT8 matmul relative error:", round(np.linalg.norm(Y - Xf @ Wf) / np.linalg.norm(Xf @ Wf), 4))
>
> W2 = Wf.copy(); W2[:, 0] *= 50                                  # one output channel with huge weights
> def err_normal_channels(Wm, per_channel):
>     s = (np.abs(Wm).max(0) if per_channel else np.abs(Wm).max()) / 127
>     Wr = np.round(Wm / s) * s
>     return np.linalg.norm(Wr[:, 1:] - Wm[:, 1:]) / np.linalg.norm(Wm[:, 1:])
> print("error on the other 31 channels: per-tensor", round(err_normal_channels(W2, False), 4),
>       "| per-channel", round(err_normal_channels(W2, True), 4))
>
> def kd_loss(z_s, z_t, T=4.0):                                   # soft-target term of Hinton et al. 2015
>     p_t = np.exp(z_t / T) / np.exp(z_t / T).sum()
>     log_p_s = z_s / T - np.log(np.exp(z_s / T).sum())
>     return T ** 2 * np.sum(p_t * (np.log(p_t) - log_p_s))       # T^2 keeps the gradient scale comparable
> print("KD loss:", round(kd_loss(np.array([2.0, 1.0, 0.1]), np.array([3.0, 1.5, -1.0])), 4))
> ```

## In code

```python
import torch, torch.nn as nn, torch.nn.functional as F, time

def fold_bn(conv, bn):                       # inference: absorb BatchNorm into the preceding conv
    s = bn.weight / torch.sqrt(bn.running_var + bn.eps)               # (C_out,)
    b = conv.bias if conv.bias is not None else torch.zeros_like(bn.running_mean)
    fused = nn.Conv2d(conv.in_channels, conv.out_channels, conv.kernel_size, conv.stride,
                      conv.padding, groups=conv.groups, bias=True)
    fused.weight.data = conv.weight.data * s[:, None, None, None]
    fused.bias.data = (b - bn.running_mean) * s + bn.bias
    return fused

conv, bn = nn.Conv2d(16, 32, 3, padding=1), nn.BatchNorm2d(32)
bn.running_mean.uniform_(-1, 1); bn.running_var.uniform_(0.5, 2); bn.eval()   # pretend it was trained
with torch.no_grad():
    x = torch.randn(1, 16, 8, 8)
    print("BN folded exactly:", torch.allclose(bn(conv(x)), fold_bn(conv, bn)(x), atol=1e-5))

class FakeQuant(torch.autograd.Function):    # QAT: round in forward, identity gradient in backward
    @staticmethod
    def forward(ctx, x, scale):
        return torch.clamp(torch.round(x / scale), -127, 127) * scale
    @staticmethod
    def backward(ctx, grad):
        return grad, None                    # straight-through estimator: treat round() as identity

class QATLinear(nn.Linear):
    def forward(self, x):                    # x: (B, in)
        scale = self.weight.detach().abs().amax(dim=1, keepdim=True) / 127   # per-output-channel, symmetric
        return F.linear(x, FakeQuant.apply(self.weight, scale), self.bias)

layer = QATLinear(64, 10)
loss = F.cross_entropy(layer(torch.randn(32, 64)), torch.randint(0, 10, (32,)))
loss.backward()                              # gradients reach the FP32 shadow weights

def latency_ms(model, x, n=50):              # measure, don't guess: warm up, then time many runs
    with torch.inference_mode():
        for _ in range(5):
            model(x)
        t0 = time.perf_counter()             # on GPU call torch.cuda.synchronize() before both clock reads
        for _ in range(n):
            model(x)
    return (time.perf_counter() - t0) / n * 1e3
print(f"{latency_ms(layer, torch.randn(256, 64)):.3f} ms")

# Real deployments: torchao (quantize_ with an INT8 config) or the vendor toolchain (TensorRT, Core ML Tools,
# LiteRT, ExecuTorch) after torch.onnx.export / torch.export. API names change between releases: check docs.
```

> [!KEY]
> Efficiency = architecture × numerics × runtime. Depthwise separable convs cut operations ~8×, INT8 cuts memory 4× and uses integer units, distillation recovers accuracy, and the compiler (fusion, kernel choice) decides what you actually get. Only on-device measurements settle it.

> [!DEF] Memory-bound operation
> An operation whose speed is limited by how fast data can be moved between memory and the processor rather than by how fast the processor can do arithmetic, because it performs only a few operations per byte loaded (low arithmetic intensity).
> *Example:* a depthwise convolution or an element-wise add on a GPU.

> [!PITFALL]
> **FLOPs are not latency.** Depthwise convolutions do few operations per byte moved, so they are memory-bound and run far below peak on GPUs; a MobileNet can be barely faster than a ResNet-50 on a big GPU. Element-wise ops, reshapes and small batch sizes also dominate in practice. Compare models by measured p50/p99 latency at the deployment batch size.

> [!PITFALL]
> PTQ failures usually come from a few places: calibrating on unrepresentative data, not folding BatchNorm before computing scales, per-tensor weight scales when one channel has outliers (the TRY shows a 0.6% vs 22% error), and quantising sensitive first/last layers. Keep those in higher precision if needed, and check accuracy per class, not just the average.

> [!DEEP] The physics of fast inference, and the bridge to LLM quantisation
> **Roofline model.** Attainable throughput \( = \min(\text{peak FLOP/s},\; \text{bandwidth} \times \text{arithmetic intensity}) \), where intensity is FLOPs per byte moved. A 1×1 conv on many channels is compute-bound; a depthwise conv has intensity of a few FLOPs per byte and is bandwidth-bound. Operator fusion (conv + BN + activation in one kernel) raises intensity by keeping data in registers or cache; this is a large part of what TensorRT and similar compilers do.
>
> **Why INT8 works.** Trained weights are roughly bell-shaped with small dynamic range per channel, and networks are robust to small additive noise; quantisation error behaves like noise of variance \( s^2/12 \). Problems appear with outliers: a few large activation channels force a large scale and crush everything else.
>
> **Transformers and LLMs.** LLM.int8() (Dettmers et al., 2022) found emergent outlier activation features in large Transformers and handled them in FP16. SmoothQuant (Xiao et al., 2022) migrates the difficulty from activations to weights with a per-channel rescaling. GPTQ (Frantar et al., 2022) quantises weights to 3–4 bits layer by layer using second-order (Hessian) error compensation; AWQ (Lin et al., 2023) protects the ~1% of weight channels that matter most, identified by activation magnitude. Weight-only INT4 is attractive for LLMs because single-stream decoding is memory-bandwidth-bound, so fewer bytes per weight directly means more tokens per second.
>
> **Floating-point formats.** FP8 (E4M3 for forward, E5M2 for gradients) is supported on NVIDIA Hopper and later and is used for both training and inference; newer GPUs add microscaling 4-bit formats (MXFP4, NVFP4) that store one shared scale per small block of values.
>
> **Searching for architectures.** MnasNet (Tan et al., 2018) put measured phone latency into the NAS reward; Once-for-All (Cai et al., 2020) trains one super-network from which sub-networks for many devices are extracted without retraining. For ViTs, token pruning and merging (ToMe, Bolya et al., 2023) remove redundant tokens between blocks, cutting cost by up to about 2× with small accuracy loss.

> [!REMEMBER]
> - Depthwise separable conv cost ratio \( 1/C_{out} + 1/k^2 \) (≈ 8–9× saving for 3×3); MobileNetV2 = expand, depthwise, linear project, residual.
> - INT8: \( r = s(q - z) \); per-channel symmetric weights, calibrated activations; PTQ first, QAT with straight-through estimator if needed.
> - Distillation \( T^2\,\mathrm{KL} \) on softened logits; always measure latency on the target hardware, at the target batch size.

### Interview angle

"Make this model run 4× faster on a phone with minimal accuracy loss." Walk through: profile on device; swap to an efficient backbone or shrink width/resolution; distil from the big model; INT8 PTQ with per-channel weights and fold BN; QAT if the drop is too big; export and let the vendor compiler fuse; re-measure p99 latency and accuracy per class.

### Check yourself
- Why is a depthwise separable conv cheaper, and by how much for 3×3? :: It splits spatial filtering (per channel) from channel mixing (1×1); cost ratio 1/C_out + 1/9, about 8–9× fewer multiply-adds.
- Why does MobileNetV2's projection layer have no ReLU? :: ReLU on a low-dimensional bottleneck destroys information; keeping the thin projection linear preserves it.
- Why must real zero be exactly representable in affine quantisation? :: Zero padding and ReLU outputs are extremely common; representing 0 exactly avoids systematic bias.
- When is QAT needed over PTQ? :: When post-training quantisation loses too much accuracy: very low bit-widths (INT4), small or depthwise-heavy models, or outlier-prone layers.
- Why can a model with fewer FLOPs be slower? :: Latency depends on memory traffic, kernel efficiency and parallelism; memory-bound ops like depthwise convs and unfused element-wise ops run far below peak.

### Flashcards
- Depthwise separable conv (MobileNetV1 2017) :: Per-channel k×k depthwise + 1×1 pointwise; cost ratio 1/C_out + 1/k².
- Inverted residual (MobileNetV2 2018) :: 1×1 expand (6×) → 3×3 depthwise → 1×1 linear projection, residual between thin ends.
- Affine quantisation :: r = s(q − z); s = (r_max − r_min)/255 for INT8; z chosen so 0 is exact.
- Per-channel quantisation :: Separate scale per output channel of the weights; protects normal channels from one channel's outliers.
- Straight-through estimator :: In QAT, treat round() as identity in the backward pass so gradients reach FP32 shadow weights.
- Knowledge distillation (Hinton 2015) :: Student matches teacher's temperature-softened outputs; loss T²·KL plus hard-label CE.
- Roofline :: Throughput = min(peak compute, bandwidth × FLOPs/byte); depthwise convs are memory-bound.
- BN folding :: W' = W·γ/σ, b' = (b − μ)·γ/σ + β; removes BatchNorm at inference.

# Rapid-fire review: vision and representation learning
<!-- mins: 15 | tags: review, interview, rapid-fire, vision, representation -->

> [!TLDR]
> A compressed pass over the whole track: one-line answers to the questions interviewers and colleagues actually ask, the formula sheet you should be able to write from memory, back-of-envelope numbers, and a set of "expert separator" questions with full answers in the Deep section. Use it the night before, and use the Check yourself and Flashcards for spaced recall.

> [!DEF] Retrieval practice
> A study technique in which you recall an answer from memory before looking at it, rather than re-reading; the effort of recalling strengthens memory far more than passive review.
> *Example:* cover the answer to "What does NMS do?", say it out loud, then uncover and check.

> [!DEF] Spaced repetition
> A review schedule that revisits each fact at increasing intervals (for example 1 day, 3 days, 1 week, 1 month), timed just before you would forget it, so long-term retention is reached with the fewest reviews.
> *Example:* a flashcard answered correctly today comes back in 3 days; one you missed comes back tomorrow.

## The problem

Knowing a topic and retrieving it in 20 seconds under pressure are different skills. Retrieval is trained by practising retrieval: answer each question below out loud **before** reading the answer, then check. Connecting ideas across lessons (contrastive loss ↔ metric learning ↔ CLIP; GNN aggregation ↔ PointNet ↔ attention) is what makes you sound like the most knowledgeable person in the room.

## The intuition

```diagram
{"type":"mindmap","center":"One-line answers","branches":[
 {"label":"Backbones","items":["ResNet: identity shortcuts","ViT: patches + attention","ConvNeXt: modern CNN","MobileNet: depthwise"]},
 {"label":"Dense tasks","items":["IoU, NMS, mAP","Focal loss: easy negs","DETR: Hungarian, no NMS","SAM: promptable masks"]},
 {"label":"Signals","items":["Triplet / ArcFace","SimCLR / MoCo: negatives","BYOL / DINO: EMA teacher","MAE: mask 75%","CLIP / SigLIP: text"],"hl":true},
 {"label":"Evaluation","items":["kNN, linear, fine-tune","Robustness sets","Leakage, equal budgets"]},
 {"label":"Other data","items":["GNN: message passing","Audio: log-Mel, CTC","Video: divided attention","3D: NeRF, 3DGS"]}]}
```

> [!ANALOGY]
> This lesson is the index card you would bring into an open-book exam: not the book, but the minimal set of cues that unlocks everything in it.

## How it works

**Backbones and recipes**

- Why do residual connections help? The block learns \( F(x) \) in \( y = x + F(x) \); identity is easy (F = 0) and gradients flow through the shortcut unchanged, so very deep nets train.
- Why 3×3 stacks (VGG)? Two 3×3 convs see 5×5 with fewer parameters (18C² vs 25C²) and an extra nonlinearity.
- What is a 1×1 conv for? Channel mixing and cheap dimensionality reduction (Inception, ResNet bottlenecks).
- ViT vs CNN? CNNs have locality and translation equivariance built in (better with less data); ViTs learn them and scale better with data and compute.
- Label smoothing? Train against \( (1-\epsilon)\,y_{\text{one-hot}} + \epsilon/K \) instead of the one-hot target; prevents over-confident logits.
- Mixup vs CutMix? Mixup blends whole images and labels linearly; CutMix pastes a patch and mixes labels by area.

**Detection and segmentation**

- IoU? Intersection area over union area of two boxes; the threshold for a "correct" detection (often 0.5, or averaged 0.5:0.95 in COCO mAP).
- NMS? Sort by score, keep the best box, delete others with IoU above a threshold, repeat.
- Focal loss? \( -(1-p_t)^\gamma \log p_t \) (with \( \alpha \) weighting, \( \gamma = 2 \)) down-weights the flood of easy background anchors in one-stage detectors.
- DETR? A fixed set of object queries, Hungarian matching to ground truth, set loss; no anchors, no NMS.
- Semantic vs instance vs panoptic? Per-pixel class; separate masks per object; both together (stuff + things).
- SAM? Image encoder + prompt encoder (points, boxes, masks; SAM 3 adds text concepts) + light mask decoder, trained on over a billion masks.

**Representation learning**

- Triplet loss? \( \max(0, d(a,p) - d(a,n) + \alpha) \); needs semi-hard or batch-hard mining.
- InfoNCE? Softmax cross-entropy where the classes are the candidates in the batch; positives on the diagonal.
- How do BYOL/DINO avoid collapse? Asymmetry (predictor, stop-gradient) and an EMA teacher; DINO adds centering and sharpening.
- Why mask 75% in MAE? Images are spatially redundant; a high ratio makes the task non-trivial and makes the encoder 4× cheaper.
- CLIP zero-shot? Embed "a photo of a {class}." per class and take the nearest to the image embedding.
- SigLIP vs CLIP? Independent sigmoid per pair (bias −10 at init) instead of a batch softmax; better at small batch, easier to shard.

**Evaluation, graphs, audio, video, 3D, efficiency**

- Linear probe vs fine-tune? Frozen features plus one linear layer vs updating everything; they can rank methods differently.
- GCN layer? \( \sigma(\hat{D}^{-1/2}(A+I)\hat{D}^{-1/2} H W) \). Over-smoothing: many layers make nodes indistinguishable.
- CTC blank? Lets frames emit nothing and separates repeated letters; collapse = merge repeats, drop blanks.
- Divided space-time attention? Attend over time, then over space: \( FN(F+N) \) instead of \( (FN)^2 \).
- NeRF vs 3DGS? Same alpha compositing; NeRF queries an MLP along rays, 3DGS rasterises sorted Gaussians in real time.
- INT8? \( r = s(q - z) \), per-channel weight scales, 4× smaller than FP32; FLOPs ≠ latency.

**Formula sheet**

$$
\text{IoU} = \frac{|A \cap B|}{|A \cup B|}, \qquad \text{FL}(p_t) = -\alpha_t (1 - p_t)^{\gamma} \log p_t
$$

$$
\mathcal{L}_{\text{InfoNCE}} = -\log \frac{e^{s(q, k^+)/\tau}}{\sum_{k} e^{s(q, k)/\tau}}, \qquad \mathcal{L}_{\text{triplet}} = \max\big(0,\, d_{ap} - d_{an} + \alpha\big)
$$

$$
\hat{C} = \sum_i T_i \alpha_i c_i, \qquad r = s\,(q - z), \qquad \text{RF}_{l} = \text{RF}_{l-1} + (k_l - 1)\prod_{i<l} s_i
$$

Symbols: \( A, B \) boxes; \( p_t \) the model's probability for the true class, \( \gamma \) the focusing parameter, \( \alpha_t \) a class weight; \( s(q,k) \) a similarity, \( \tau \) a temperature, \( k^+ \) the positive key; \( d_{ap}, d_{an} \) anchor–positive and anchor–negative distances; \( T_i, \alpha_i, c_i \) transmittance, opacity and colour of sample \( i \); \( s, q, z \) quantisation scale, integer and zero point; \( \text{RF}_l \) the receptive field after layer \( l \) with kernel \( k_l \) and strides \( s_i \).

```diagram
{"type":"compare","title":"Which tool when? (2026 defaults)","cols":[
 {"title":"Frozen features","points":["Retrieval, clustering, few-shot","DINOv2/v3 for dense + global","SigLIP / CLIP when text matters","kNN or linear probe on top"],"verdict":"No training budget","hl":true},
 {"title":"Fine-tuned backbone","points":["Domain shift (medical, satellite)","MAE-style init fine-tunes best","LLRD, strong augmentation","Watch robustness (WiSE-FT)"],"verdict":"Labels available"},
 {"title":"Edge deployment","points":["MobileNetV4, EfficientNet-Lite","YOLO-family for detection","Distil from a big teacher","INT8 PTQ, then QAT"],"verdict":"Latency budget"}]}
```

## Worked example: back-of-envelope numbers

- **ViT tokens.** 224 px with 16-px patches: \( 14^2 = 196 \) tokens, \( 196^2 = 38{,}416 \) attention pairs. At 384 px: 576 tokens and 331,776 pairs, 8.6× more attention for 2.9× more pixels. DINOv2's 518 px with 14-px patches: 1,369 tokens.
- **Receptive field.** Three 3×3 stride-1 convs: \( 1 + 2 + 2 + 2 = 7 \). A 7×7 stride-2 conv, then 3×3 stride-2 pool, then 3×3 conv: \( 1 + 6 + 2\cdot2 + 2\cdot4 = 19 \).
- **Parameters.** A 3×3 conv from 256 to 256 channels: \( 9 \cdot 256 \cdot 256 + 256 = 590{,}080 \).
- **Chance-level InfoNCE** with 32,768 candidates: \( \ln 32768 = 10.4 \); a CLIP run whose loss starts far from this has a bug.
- **Memory.** 7B parameters: 14 GB in FP16/BF16, 7 GB in INT8, 3.5 GB in INT4 (weights only).
- **IoU.** Boxes (0,0,10,10) and (5,5,15,15): intersection 25, union 175, IoU 0.143.

> [!TRY]
> A pocket calculator for the numbers above (NumPy / plain Python).
>
> ```python
> import numpy as np
>
> def conv_params(k, cin, cout, bias=True): return k * k * cin * cout + (cout if bias else 0)
> def receptive_field(layers):                      # layers: list of (kernel, stride)
>     rf, jump = 1, 1
>     for k, s in layers:
>         rf += (k - 1) * jump                      # each layer widens the view by (k-1) input-strides
>         jump *= s
>     return rf
> def iou(a, b):                                    # boxes as (x1, y1, x2, y2)
>     iw = max(0, min(a[2], b[2]) - max(a[0], b[0])); ih = max(0, min(a[3], b[3]) - max(a[1], b[1]))
>     inter = iw * ih
>     return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter)
>
> print("3x3 conv 256->256 params:", conv_params(3, 256, 256))
> print("RF of three 3x3 stride-1 convs:", receptive_field([(3, 1)] * 3))
> print("RF of conv7/2 -> pool3/2 -> conv3/1:", receptive_field([(7, 2), (3, 2), (3, 1)]))
> for img, p in [(224, 16), (384, 16), (224, 14), (518, 14)]:
>     n = (img // p) ** 2
>     print(f"ViT {img}px, patch {p}: {n} tokens, {n * n:,} attention pairs")
> print("IoU of (0,0,10,10) and (5,5,15,15):", round(iou((0, 0, 10, 10), (5, 5, 15, 15)), 4))
> print("chance-level InfoNCE loss with 32,768 candidates:", round(np.log(32768), 2))
> print("7B model weights, GB: FP16", 2 * 7e9 / 1e9, "| INT8", 7e9 / 1e9, "| INT4", 0.5 * 7e9 / 1e9)
> ```

> [!KEY]
> Three ideas recur across the whole track: **permutation-invariant aggregation** (GNN neighbours, PointNet points, attention over tokens), **contrastive softmax over candidates** (metric learning, SimCLR, MoCo, CLIP), and **alpha compositing / weighted sums** (attention, NeRF, 3DGS). Seeing them as one idea in many costumes is what expertise looks like.

> [!PITFALL]
> Quoting a number without its protocol. "85.9% on ImageNet" means nothing without model size, resolution, pre-training data, and whether it is linear probe, fine-tune or zero-shot. Always attach the protocol when you cite results.

> [!DEEP] Expert separator questions, with answers
> **Why do ViTs need more data than CNNs, and what changed that?** They lack locality and translation-equivariance priors, so they must learn them; with ImageNet-1k alone, the original ViT underperformed ResNets. DeiT closed the gap with strong augmentation, regularisation and distillation; self-supervised pre-training (MAE, DINO) and web-scale data removed it.
>
> **Why does the SimCLR projection head get thrown away?** The contrastive loss makes the projector's output invariant to the augmentations, discarding information (colour, orientation) that downstream tasks may need; the layer before it keeps more. Empirically, in SimCLR's linear evaluation the features before the head were more than 10 points better.
>
> **Why did MoCo need "shuffling BN"?** With BatchNorm, the query and its positive key computed in the same batch can communicate through batch statistics, letting the model cheat the pretext task. Shuffling samples across GPUs for the key encoder breaks the leak.
>
> **Why is DETR slow to converge, and how was it fixed?** Each query starts with global, near-uniform cross-attention and the one-to-one matching gives sparse supervision. Deformable DETR (sparse sampling around reference points) and denoising/query-anchor variants (DN-DETR, DINO-DETR) cut training from 500 epochs to tens.
>
> **Why is CLIP robust to distribution shift but less so after ImageNet fine-tuning?** Zero-shot CLIP never fits ImageNet-specific shortcuts; fine-tuning does, moving it back to the "accuracy on the line" trend. Weight-space ensembling of zero-shot and fine-tuned weights (WiSE-FT) recovers much of the robustness.
>
> **Mean vs sum aggregation in GNNs?** Sum is injective on multisets and reaches 1-WL power (GIN); mean captures distributions (good for degree-agnostic signals); max captures the presence of salient neighbours. The choice is about what the task needs to distinguish.
>
> **Why are depthwise convolutions slow on GPUs despite few FLOPs?** Low arithmetic intensity: each weight is reused only \( H \times W \) times within a single channel, so the kernel is bound by memory bandwidth, and per-channel work underutilises wide matrix units.
>
> **Why can't NeRF generalise to new scenes, and what does?** The MLP weights are the scene; there is no encoder from images to representation. Feed-forward models (pixelNeRF, DUSt3R, VGGT, pixelSplat) learn that mapping across many scenes.

> [!REMEMBER]
> - Answer out loud first, then check; retrieval is the skill being trained.
> - Carry the formula sheet (IoU, focal, InfoNCE, triplet, volume rendering, quantisation, receptive field) in your head.
> - Always attach the protocol (data, size, resolution, probe vs fine-tune) to any number you quote.

### Check yourself
- In one sentence each, how do SimCLR, BYOL and MAE avoid collapse? :: SimCLR: negatives in the softmax make identical embeddings costly. BYOL: predictor + stop-gradient asymmetry with an EMA target. MAE: it reconstructs pixels, so a constant output cannot minimise the loss.
- What is the receptive field of five stacked 3×3 stride-1 convolutions? :: 1 + 5 × 2 = 11 pixels.
- How many tokens does a ViT-B/16 produce at 384×384, and how does attention cost scale vs 224? :: 24² = 576 tokens (+ CLS); attention pairs grow (576/196)² ≈ 8.6×.
- Name a common idea shared by GNN aggregation, PointNet and self-attention. :: Permutation-invariant (or equivariant) aggregation over an unordered set with shared weights.
- Why is "MobileNet has 10× fewer FLOPs so it is 10× faster" wrong? :: Latency is set by memory traffic, kernel efficiency and hardware utilisation; depthwise convs are memory-bound, so real speed-ups are much smaller, especially on GPUs.

### Flashcards
- Residual block :: y = x + F(x); identity is easy to represent and gradients pass through the shortcut, enabling very deep nets.
- Focal loss :: −α_t(1 − p_t)^γ log p_t, γ = 2; down-weights easy negatives in dense detectors.
- DETR in one line :: Object queries + Transformer + Hungarian matching set loss; no anchors, no NMS.
- Collapse guards :: Negatives (SimCLR/MoCo), predictor + stop-grad + EMA (BYOL), centering + sharpening (DINO), reconstruction target (MAE).
- Receptive field recurrence :: RF_l = RF_{l−1} + (k_l − 1)·(product of earlier strides).
- Chance-level InfoNCE :: ln(number of candidates), e.g. ln 32768 ≈ 10.4 for CLIP's batch.
- Three recurring ideas :: Permutation-invariant aggregation, contrastive softmax over candidates, weighted-sum compositing.
- Quote with protocol :: Model size, resolution, pre-training data, and linear probe vs fine-tune vs zero-shot.
