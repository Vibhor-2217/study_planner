# Deep learning: map of the track and why it works now
<!-- mins: 8 | tags: deep-learning, overview, history -->

## The problem deep learning solves

Classic ML (linear and logistic regression, trees, SVMs) needs good input features. For tabular data a human can design them: age, income, number of past purchases. For an image, a sound clip or a sentence, nobody can write down the features by hand.

A 224x224 colour image is 150,528 numbers. "Is there a cat?" is not a linear function of those pixel values. Before 2012, vision researchers spent years hand-designing feature extractors (SIFT, HOG) and fed them to a linear classifier.

Deep learning replaces hand-designed features with **learned** features. The network is a stack of simple layers. Early layers learn edges, middle layers learn textures and parts, late layers learn whole objects. This is called **representation learning**.

## The one-paragraph definition

A deep network is a function `y = f(x; θ)` built by composing many simple differentiable functions (layers), with millions or billions of parameters `θ`. We pick `θ` by minimising a loss with gradient descent. The gradients come from **backpropagation**, which is the chain rule applied mechanically.

That is it. Everything else in this track is about making that recipe work: what layers to use, how to compute gradients efficiently, how to keep training stable, how to write it in PyTorch, and how to read code that does it.

## What changed around 2012

The core ideas (neurons 1958, backprop 1986, CNNs 1989, LSTMs 1997) are old. Three things changed together.

| Ingredient | What happened | Why it mattered |
|---|---|---|
| Data | ImageNet (2009): 1.2M labelled images, 1000 classes; later web-scale text | Big models overfit small data; large data lets large models generalise |
| Compute | GPUs + CUDA (2007); AlexNet (2012) trained on two consumer GPUs | Neural nets are mostly matrix multiplies, which GPUs do massively in parallel |
| Algorithms | ReLU, dropout, good initialisation, BatchNorm, Adam, residual connections, transformers | Made deep stacks trainable without gradients vanishing or exploding |

Software was the fourth ingredient. Frameworks with automatic differentiation (Theano, TensorFlow, PyTorch) mean you write only the forward computation; gradients are derived for you.

AlexNet cut ImageNet top-5 error from about 26% to 15% in 2012. Within three years, learned features had replaced hand-designed ones in vision, speech and then language.

## A useful mental model

```text
input x  ->  [layer 1]  ->  [layer 2]  ->  ...  ->  [layer L]  ->  prediction  ->  loss
              learned        learned                  learned
             features       features                  output

backward:  gradients of the loss flow right-to-left through every layer
update:    every parameter moves a little against its gradient
```

Training repeats forward, backward, update millions of times on mini-batches of data.

## When deep learning is NOT the answer

For small tabular datasets (thousands of rows, meaningful columns), gradient-boosted trees (XGBoost, LightGBM) usually beat neural nets and need far less tuning. Deep learning wins when the input is high-dimensional and raw: images, audio, text, video, or when you have a lot of data.

## Map of this track

| Part | Lessons | You will be able to |
|---|---|---|
| Foundations | neuron, MLP, activations, shapes | Write the forward pass of a network on paper |
| Gradients | backprop by hand, autograd from scratch | Explain exactly what `loss.backward()` computes |
| Making training work | optimisers, init, normalisation, regularisation | Choose sensible defaults and explain why |
| PyTorch | tensors, autograd, modules, training loop, GPUs, debugging | Write and debug a full training script |
| Architectures | CNNs, transfer learning, RNNs/LSTMs, embeddings, attention, autoencoders/GANs | Recognise and reason about classic architectures |
| Reading code | ResNet block, training script walkthrough, rapid-fire | Read AI-generated or research PyTorch code confidently |

Transformers and LLMs are covered in depth in the separate GenAI track. This track ends exactly where they begin: attention.

## How to study this track

Do the small numeric examples by hand before reading the code. When you see code, say the shape of every tensor out loud. The "Try it" snippets run in Google Colab (Runtime -> Change runtime type -> GPU for the GPU lessons); PyTorch is preinstalled there.

### Interview angle

"Why did deep learning take off in 2012 when backprop existed in 1986?" Answer with data, compute and algorithmic tricks, plus autodiff frameworks. A follow-up is "when would you not use deep learning?" Say small tabular data, need for interpretability, or tight latency/compute budgets.

### Check yourself
- What does "representation learning" mean? :: The model learns its own features from raw input (edges -> parts -> objects) instead of a human hand-designing them.
- Name the three ingredients that changed around 2012. :: Large labelled datasets (ImageNet), GPU compute (CUDA), and algorithmic tricks (ReLU, dropout, better init, later BatchNorm/Adam/ResNets).
- What is a deep network in one sentence? :: A composition of many simple differentiable layers with parameters fitted by gradient descent, with gradients computed by backpropagation.
- On what kind of data do gradient-boosted trees often beat deep nets? :: Small-to-medium tabular data with meaningful columns.

### Flashcards
- Representation learning :: Learning useful features from raw data automatically rather than hand-engineering them.
- AlexNet (2012) :: CNN trained on GPUs that cut ImageNet top-5 error from ~26% to ~15%, starting the deep learning boom.
- ImageNet :: Dataset of ~1.2M labelled images in 1000 classes used for the ILSVRC benchmark.
- Why GPUs suit neural nets :: Networks are dominated by matrix multiplications, which GPUs run in massive parallel.
- Backpropagation :: The chain rule applied systematically from the loss back through every layer to get all parameter gradients.
- Autodiff frameworks :: PyTorch/TensorFlow/JAX: you write the forward pass; gradients are derived automatically.

# The neuron and the perceptron
<!-- mins: 9 | tags: deep-learning, neuron, perceptron, logistic-regression -->

## The problem

You already know logistic regression: `p = sigmoid(w · x + b)`. It draws one straight line (a hyperplane) through feature space. Deep learning builds bigger models out of exactly this unit. So the first step is to see logistic regression as a "neuron".

## The artificial neuron

A neuron takes a vector of inputs, computes a weighted sum plus a bias, then applies a non-linear function called the **activation**.

```text
x1 ---w1---\
x2 ---w2----+--> z = w1*x1 + w2*x2 + w3*x3 + b --> a = f(z)
x3 ---w3---/
```

- `z = w · x + b` is the **pre-activation** (also called the logit when it is the final output).
- `a = f(z)` is the **activation** (the neuron's output).
- With `f = sigmoid` and a cross-entropy loss, a single neuron **is** logistic regression.

The biological story (dendrites, firing) inspired the name. Do not lean on it. A neuron is a dot product, a bias and a non-linearity.

## Worked example

Inputs `x = [1, 2]`, weights `w = [0.5, -0.25]`, bias `b = 0.1`.

- `z = 0.5*1 + (-0.25)*2 + 0.1 = 0.5 - 0.5 + 0.1 = 0.1`
- `sigmoid(0.1) = 1 / (1 + e^-0.1) ≈ 0.525`

The neuron outputs 0.525: barely more confident in class 1 than class 0, because `z` is close to 0.

## The perceptron (Rosenblatt, 1958)

The perceptron is the historical ancestor. It uses a **step** activation: output 1 if `z > 0`, else 0. Its learning rule is:

```text
for each example (x, y):
    y_hat = 1 if w · x + b > 0 else 0
    w = w + lr * (y - y_hat) * x
    b = b + lr * (y - y_hat)
```

If the prediction is right, `y - y_hat = 0` and nothing changes. If it predicted 0 but should be 1, the weights move towards `x`. If the data is linearly separable, this is guaranteed to converge.

The step function has zero derivative almost everywhere, so you cannot use gradient descent through it. Swapping the step for a smooth function (sigmoid) gives a differentiable neuron, which is what made multi-layer training possible.

## The XOR wall

One neuron draws one line. XOR is not separable by one line:

```text
x2
 1 |  1     0
 0 |  0     1
   +-----------
      0     1   x1
```

No single line puts both 1s on one side and both 0s on the other. Minsky and Papert pointed this out in 1969 and funding for neural nets collapsed for over a decade. The fix is to stack neurons into layers, which is the next lesson.

## In code

```python
import torch

x = torch.tensor([1.0, 2.0])          # one input example with 2 features
w = torch.tensor([0.5, -0.25])        # one weight per input
b = torch.tensor(0.1)                 # bias (a scalar)

z = w @ x + b                         # dot product + bias -> tensor(0.1000)
a = torch.sigmoid(z)                  # activation -> tensor(0.5250)
print(z.item(), a.item())
```

A **layer** is many neurons sharing the same input. Stack their weight vectors as the rows of a matrix `W` with shape `(n_out, n_in)` and you compute all neurons at once: `a = f(W @ x + b)`.

```python
import torch

W = torch.tensor([[0.5, -0.25],       # neuron 1's weights
                  [1.0,  1.0 ],       # neuron 2's weights
                  [-1.0, 0.5 ]])      # neuron 3's weights -> W has shape (3, 2)
b = torch.tensor([0.1, 0.0, -0.5])    # one bias per neuron -> shape (3,)
x = torch.tensor([1.0, 2.0])          # shape (2,)

a = torch.sigmoid(W @ x + b)          # (3,2) @ (2,) -> (3,), one output per neuron
print(a)                              # tensor([0.5250, 0.9526, 0.3775])
```

Check neuron 2: `z = 1*1 + 1*2 + 0 = 3`, `sigmoid(3) ≈ 0.953`. Neuron 3: `z = -1 + 1 - 0.5 = -0.5`, `sigmoid(-0.5) ≈ 0.378`.

## Try it

Run the second snippet in Colab. Then change `W` so that neuron 3 outputs more than 0.9 and confirm by computing `z` by hand first.

## Pitfalls

- "A neuron is a perceptron." Historically the perceptron uses a step function and a non-gradient update rule. Modern neurons use smooth or piecewise-linear activations and gradient descent.
- Forgetting the bias. Without `b`, every decision boundary must pass through the origin.

### Interview angle

"How is logistic regression related to a neural network?" It is a one-neuron network with a sigmoid activation and cross-entropy loss. Follow-up: "Why can't a single perceptron learn XOR?" Because XOR is not linearly separable and one neuron produces a linear decision boundary.

### Check yourself
- What two operations does a neuron perform? :: A weighted sum plus bias `z = w · x + b`, then a non-linear activation `a = f(z)`.
- Compute the output of a sigmoid neuron with x=[1,2], w=[0.5,-0.25], b=0.1. :: z = 0.1, sigmoid(0.1) ≈ 0.525.
- Why can't you train a step-function perceptron with gradient descent? :: The step function's derivative is zero almost everywhere (undefined at 0), so no gradient signal flows.
- What shape is the weight matrix of a layer with 2 inputs and 3 neurons? :: (3, 2), one row per neuron, i.e. (n_out, n_in).

### Flashcards
- Neuron :: `a = f(w · x + b)`: weighted sum, bias, non-linear activation.
- Pre-activation `z` :: The value `w · x + b` before the activation function is applied.
- Logistic regression as a network :: A single neuron with sigmoid activation trained with binary cross-entropy.
- Perceptron update rule :: `w += lr * (y - y_hat) * x`; only changes weights on mistakes.
- XOR problem :: Not linearly separable, so a single neuron cannot solve it; needs a hidden layer.
- Layer as a matrix :: Stack neuron weight vectors as rows of `W` (n_out, n_in); compute `f(W @ x + b)` for all neurons at once.

# Multi-layer perceptrons and why non-linearity matters
<!-- mins: 10 | tags: deep-learning, mlp, universal-approximation -->

## The problem

One neuron gives one linear boundary. Real problems (XOR, images, language) need curved, complicated boundaries. The fix: feed the outputs of one layer of neurons into another layer.

## The multi-layer perceptron (MLP)

An MLP (also "fully connected network" or "feed-forward network") is layers of neurons where every neuron in one layer connects to every neuron in the next.

```text
input (2)      hidden (3)        output (1)
  x1 ----------- h1 ---\
     \  /    \  /       \
      \/      \/         >---- y
      /\      /\        /
  x2 ----------- h2 ---/
              \- h3 --/
```

For a two-layer MLP:

```text
h = relu(W1 @ x + b1)      # hidden layer, W1 shape (hidden, in)
y = W2 @ h + b2            # output layer, W2 shape (out, hidden)
```

The **hidden** layer is anything between input and output. "Depth" is the number of layers with weights; "width" is the number of neurons per layer.

## Why the non-linearity is essential

Remove the `relu` and stack two linear layers:

```text
y = W2 @ (W1 @ x + b1) + b2
  = (W2 @ W1) @ x + (W2 @ b1 + b2)
  = W' @ x + b'
```

The result is a single linear layer with `W' = W2 @ W1`. No matter how many linear layers you stack, the whole network is still linear and still cannot solve XOR. The activation function between layers is what lets depth add expressive power.

Concrete check: `W1 = [[2]]`, `W2 = [[3]]`, biases 0. Two layers compute `3 * (2 * x) = 6x`, identical to one layer with weight 6.

## Solving XOR by hand

Use two hidden ReLU neurons and one linear output:

```text
h1 = relu(x1 + x2)
h2 = relu(x1 + x2 - 1)
y  = h1 - 2*h2
```

| x1 | x2 | h1 | h2 | y |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 1 | 0 | 1 |
| 1 | 1 | 2 | 1 | 0 |

The hidden layer maps the four points into a new space where a linear output can separate them. That is the core idea of deep learning: **each layer transforms the data into a representation where the next step is easier**.

## Universal approximation intuition

The universal approximation theorem (Cybenko 1989, Hornik 1991) says: an MLP with one hidden layer and enough neurons can approximate any continuous function on a bounded region to any accuracy.

Intuition with ReLU: each ReLU neuron is a "hinge", flat then sloped. Adding hinges with different positions and slopes builds a piecewise-linear curve. With enough pieces you can trace any smooth curve as closely as you want.

```text
target curve:      ___/\___/\__
sum of hinges:     ___/\___/\__   (straight segments joined at kinks)
```

What the theorem does **not** say:

- It does not say how many neurons you need (could be astronomically many).
- It does not say gradient descent will find the right weights.
- It does not say the network will generalise to new data.

In practice, **deep** networks (many layers of moderate width) represent useful functions with far fewer parameters than one huge wide layer, because they reuse intermediate features (edges reused for many shapes, shapes reused for many objects).

## Counting parameters

A Linear layer from `n_in` to `n_out` has `n_in * n_out` weights plus `n_out` biases.

MLP 784 -> 256 -> 10 (MNIST):

- Layer 1: `784*256 + 256 = 200,960`
- Layer 2: `256*10 + 10 = 2,570`
- Total: `203,530` parameters

## In PyTorch

```python
import torch
import torch.nn as nn

model = nn.Sequential(          # layers applied in order
    nn.Linear(2, 3),            # W1: (3, 2), b1: (3,)
    nn.ReLU(),                  # elementwise max(0, z)
    nn.Linear(3, 1),            # W2: (1, 3), b2: (1,)
)
x = torch.tensor([[0., 1.]])    # a batch of 1 example with 2 features -> shape (1, 2)
print(model(x).shape)           # torch.Size([1, 1])
print(sum(p.numel() for p in model.parameters()))  # 2*3+3 + 3*1+1 = 13
```

## Try it

Train that model on XOR in Colab:

```python
import torch, torch.nn as nn
torch.manual_seed(0)
X = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])  # 4 examples
y = torch.tensor([[0.], [1.], [1.], [0.]])                   # XOR labels
model = nn.Sequential(nn.Linear(2, 8), nn.ReLU(), nn.Linear(8, 1))
opt = torch.optim.Adam(model.parameters(), lr=0.05)
for step in range(500):
    loss = nn.functional.binary_cross_entropy_with_logits(model(X), y)
    opt.zero_grad(); loss.backward(); opt.step()
print(torch.sigmoid(model(X)).round().flatten())  # expect tensor([0., 1., 1., 0.])
```

Now delete `nn.ReLU()` and rerun. The loss stalls near 0.693 (= ln 2) because the network is linear again.

## Pitfalls

- Thinking more linear layers add capacity. Without activations, they collapse to one.
- Reading the universal approximation theorem as "one hidden layer is enough in practice". It is an existence result, not a training recipe.

### Interview angle

"Why do we need activation functions?" is one of the most common DL questions. Show the algebra `W2(W1x + b1) + b2 = W'x + b'`. Follow-up: "Then why go deep instead of wide?" Depth composes and reuses features, giving exponentially more expressive functions per parameter.

### Check yourself
- Show why two stacked linear layers are equivalent to one. :: `W2(W1 x + b1) + b2 = (W2 W1) x + (W2 b1 + b2)`, a single linear map.
- Give a 2-hidden-ReLU network that computes XOR. :: `h1 = relu(x1+x2)`, `h2 = relu(x1+x2-1)`, `y = h1 - 2*h2`.
- What does the universal approximation theorem NOT guarantee? :: How many neurons are needed, that gradient descent finds the weights, or that the model generalises.
- How many parameters in an MLP 784 -> 256 -> 10? :: 784*256+256 + 256*10+10 = 203,530.

### Flashcards
- MLP :: Stack of fully connected layers with non-linear activations between them.
- Hidden layer :: Any layer between input and output; it learns an intermediate representation.
- Stacked linear layers :: Collapse to a single linear layer; non-linearities are what give depth its power.
- Universal approximation theorem :: One hidden layer with enough units can approximate any continuous function on a compact set.
- Parameters of Linear(n_in, n_out) :: `n_in * n_out + n_out` (weights plus biases).
- Why depth over width :: Deep nets compose and reuse features, representing complex functions with far fewer parameters.

# Activation functions and vanishing gradients
<!-- mins: 11 | tags: deep-learning, activations, relu, gelu, softmax -->

## The problem

The previous lesson showed you need a non-linearity. But which one? The choice decides whether gradients survive the trip backwards through many layers. Bad choices made deep nets untrainable for decades.

## Why derivatives matter

During backprop, the gradient reaching layer 1 is a **product** of per-layer factors, each including the activation's derivative `f'(z)`. If each factor is below 1, the product shrinks exponentially with depth. If above 1, it explodes.

Example: sigmoid's derivative is at most 0.25. Through 10 sigmoid layers, even in the best case the gradient is scaled by `0.25^10 ≈ 9.5e-7`. Early layers barely learn. This is the **vanishing gradient problem**.

## The catalogue

| Name | Formula | Range | Derivative notes | Where used |
|---|---|---|---|---|
| Sigmoid | `1 / (1 + e^-z)` | (0, 1) | max 0.25 at z=0; ~0 for large abs(z) | Binary output, gates in LSTMs |
| Tanh | `(e^z - e^-z)/(e^z + e^-z)` | (-1, 1) | max 1 at z=0; saturates | RNN hidden states |
| ReLU | `max(0, z)` | [0, inf) | 1 if z>0, 0 if z<0 | Default for CNNs/MLPs |
| Leaky ReLU | `z if z>0 else 0.01*z` | (-inf, inf) | 1 or 0.01, never 0 | Avoids dead ReLUs, GANs |
| GELU | `z * Φ(z)` (Φ = standard normal CDF) | ~(-0.17, inf) | smooth, small negative dip | BERT, GPT-2/3, ViT |
| SiLU / Swish | `z * sigmoid(z)` | ~(-0.28, inf) | smooth | EfficientNet, inside SwiGLU |
| Softmax | `e^zi / sum_j e^zj` | each in (0,1), sum 1 | vector function | Final layer for multi-class |

## Numbers to feel the shapes

| z | sigmoid | tanh | ReLU | GELU | SiLU |
|---|---|---|---|---|---|
| -3 | 0.047 | -0.995 | 0 | -0.004 | -0.142 |
| -1 | 0.269 | -0.762 | 0 | -0.159 | -0.269 |
| 0 | 0.5 | 0 | 0 | 0 | 0 |
| 1 | 0.731 | 0.762 | 1 | 0.841 | 0.731 |
| 3 | 0.953 | 0.995 | 3 | 2.996 | 2.858 |

Sigmoid and tanh **saturate**: at z = 3 they are almost flat, so their derivative is almost 0. ReLU never saturates for positive inputs: derivative exactly 1.

## ReLU: the 2012 breakthrough

ReLU's derivative is 1 for positive inputs, so gradients pass through unchanged. It is also cheap: one comparison. AlexNet showed ReLU nets train several times faster than tanh nets.

Its weakness is the **dead ReLU**. If a neuron's pre-activation is negative for every input (say after a big bad update), its gradient is 0 forever and it never recovers. Leaky ReLU keeps a small slope (0.01) on the negative side to prevent this.

## GELU and SiLU: smooth ReLUs

GELU and SiLU look like ReLU but are smooth around zero and let small negative values through. Empirically they train slightly better in transformers. You do not need to derive them; recognise them in code: `nn.GELU()`, `F.gelu`, `nn.SiLU()`, `F.silu`.

## SwiGLU: the gated variant in modern LLMs

LLaMA, Mistral and most recent LLMs use SwiGLU in their feed-forward block. It uses **two** input projections and multiplies them elementwise:

```text
SwiGLU(x) = (silu(x @ W1) * (x @ W3)) @ W2
```

One branch acts as a learned "gate" on the other. That is why LLaMA code has three weight matrices (`w1`, `w2`, `w3`) in its MLP instead of two.

## Softmax: turning scores into probabilities

Softmax takes a vector of logits and returns a probability distribution. Example `z = [2, 1, 0]`:

- `e^2 = 7.389`, `e^1 = 2.718`, `e^0 = 1`, sum = 11.107
- softmax = `[0.665, 0.245, 0.090]`

Softmax is invariant to adding a constant to all logits. Implementations subtract `max(z)` first to avoid overflow in `exp`.

In PyTorch, **do not** apply softmax before `nn.CrossEntropyLoss`. It expects raw logits and applies `log_softmax` internally in a numerically stable way.

## In code

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

z = torch.tensor([-3., -1., 0., 1., 3.])
print(torch.sigmoid(z))          # elementwise sigmoid
print(torch.tanh(z))
print(F.relu(z))                 # tensor([0., 0., 0., 1., 3.])
print(F.leaky_relu(z, 0.01))     # negative slope 0.01
print(F.gelu(z))
print(F.silu(z))

logits = torch.tensor([2., 1., 0.])
print(F.softmax(logits, dim=-1)) # tensor([0.6652, 0.2447, 0.0900])

class SwiGLU(nn.Module):         # the LLaMA-style feed-forward block
    def __init__(self, d, hidden):
        super().__init__()
        self.w1 = nn.Linear(d, hidden, bias=False)  # gate projection
        self.w3 = nn.Linear(d, hidden, bias=False)  # value projection
        self.w2 = nn.Linear(hidden, d, bias=False)  # back down to model width
    def forward(self, x):
        return self.w2(F.silu(self.w1(x)) * self.w3(x))  # gate * value, then project
```

## Try it

Measure vanishing gradients directly:

```python
import torch
for act in [torch.sigmoid, torch.relu]:
    x = torch.tensor(0.5, requires_grad=True)
    h = x
    for _ in range(20):          # 20 "layers" with weight 1
        h = act(h)
    h.backward()
    print(act.__name__, x.grad.item())  # sigmoid: ~1e-13, relu: 1.0
```

## Pitfalls

- Putting ReLU on the final layer of a regression model that must predict negative numbers.
- Applying softmax and then `CrossEntropyLoss` (double softmax). The model still trains, badly.
- Using sigmoid in hidden layers of a deep network. Use ReLU/GELU unless you have a reason.

### Interview angle

"Why ReLU over sigmoid?" Non-saturating for positive inputs (gradient 1), cheap, sparse activations. Follow-ups: "What is a dead ReLU and how do you fix it?" (Leaky ReLU, lower learning rate, good init) and "Why does LLaMA have three matrices in its MLP?" (SwiGLU gating).

### Check yourself
- Why does sigmoid cause vanishing gradients in deep networks? :: Its derivative is at most 0.25 and near 0 when saturated, so multiplying many such factors shrinks the gradient exponentially.
- Compute softmax([2, 1, 0]). :: About [0.665, 0.245, 0.090].
- What is a dead ReLU? :: A ReLU unit whose input is negative for all data, so its output and gradient are always 0 and it never updates.
- Write the SwiGLU formula. :: `(silu(x @ W1) * (x @ W3)) @ W2`.
- Should you apply softmax before `nn.CrossEntropyLoss`? :: No. It expects raw logits and applies log-softmax internally.

### Flashcards
- Vanishing gradient :: Gradients shrink exponentially through layers because each multiplies by a factor below 1 (e.g. sigmoid' ≤ 0.25).
- ReLU :: `max(0, z)`; derivative 1 for z>0, 0 for z<0; non-saturating, cheap, default for hidden layers.
- Leaky ReLU :: `z` if z>0 else `0.01 z`; keeps a small gradient for negatives to avoid dead units.
- GELU :: `z * Φ(z)`; smooth ReLU used in BERT/GPT.
- SiLU / Swish :: `z * sigmoid(z)`; smooth ReLU-like activation used in SwiGLU.
- SwiGLU :: Gated FFN `(silu(xW1) * xW3) W2`, used in LLaMA-family models.
- Softmax :: `exp(z_i) / sum_j exp(z_j)`; turns logits into a probability distribution; subtract max for stability.
- Saturation :: Region where an activation is flat (large abs(z) for sigmoid/tanh), so its gradient is ~0.

# Forward pass with shapes: the batch dimension
<!-- mins: 12 | tags: deep-learning, tensors, shapes, pytorch -->

## The problem

Most bugs in deep learning code are shape bugs. Most confusion when reading someone else's (or an AI's) PyTorch code is "what shape is this tensor right now?". If you can track shapes, you can read almost any model. This lesson is that skill.

## The batch dimension

We never feed one example at a time. We feed a **batch** of `N` examples stacked along a new first axis. GPUs are efficient on big matrix multiplies, and averaging the gradient over a batch gives a less noisy estimate.

So a single input vector `x` of shape `(784,)` becomes a batch `X` of shape `(N, 784)`. Every row is one example.

With a batch, the layer formula flips to row-vector form:

```text
single example:  h = W @ x + b        W: (out, in), x: (in,)     -> h: (out,)
batch:           H = X @ W.T + b      X: (N, in),   W.T: (in, out) -> H: (N, out)
```

`b` has shape `(out,)` and is **broadcast** (copied) across all `N` rows. PyTorch's `nn.Linear` stores `W` as `(out_features, in_features)` and computes `X @ W.T + b`.

## The matmul shape rule

`(a, b) @ (b, c) -> (a, c)`. The inner dimensions must match and disappear.

For more than two dimensions, `@` treats all leading dims as batch dims and multiplies the last two: `(B, T, C) @ (C, D) -> (B, T, D)`. This is how a Linear layer works on a sequence: it is applied to the last dimension at every position.

## Worked trace: MNIST MLP

Batch of 64 grayscale 28x28 images. Write the shape after every line:

```text
x                       (64, 1, 28, 28)   N, channels, height, width
flatten(start_dim=1)    (64, 784)         1*28*28 = 784
Linear(784, 256)        (64, 256)         (64,784) @ (784,256)
ReLU                    (64, 256)         elementwise: shape unchanged
Linear(256, 10)         (64, 10)          one logit per class per example
CrossEntropyLoss(y)     ()                y: (64,) integer class ids; loss is a scalar
```

Elementwise ops (activations, dropout, adding a bias) never change shape. Linear layers change only the last dimension. Reductions (`sum`, `mean`, `max` over a `dim`) remove that dimension unless `keepdim=True`.

## Naming conventions you will see

| Letter | Meaning | Typical in |
|---|---|---|
| `N` or `B` | batch size | everywhere |
| `C` | channels (images) or embedding size (transformers) | CNNs, GPT code |
| `H, W` | height, width | CNNs |
| `T` or `L` or `S` | sequence length (time steps, tokens) | RNNs, transformers |
| `D` or `d_model` | feature/model dimension | transformers |
| `V` | vocabulary size | language models |

PyTorch images are **channels-first**: `(N, C, H, W)`. NumPy/PIL/TensorFlow images are usually `(H, W, C)`. Converting between them is a common source of bugs.

## A transformer-style trace

You will see this pattern in every language model. Batch of 8 sequences of 128 tokens, vocabulary 50,000, model width 512:

```text
tokens                  (8, 128)          integer ids, dtype int64
Embedding(50000, 512)   (8, 128, 512)     each id replaced by a 512-vector
Linear(512, 2048)       (8, 128, 2048)    applied at every position
GELU                    (8, 128, 2048)
Linear(2048, 512)       (8, 128, 512)
Linear(512, 50000)      (8, 128, 50000)   logits over vocabulary at every position
logits.view(-1, 50000)  (1024, 50000)     flatten batch and time for the loss
targets.view(-1)        (1024,)
```

## The shape-manipulation vocabulary

```python
import torch
x = torch.randn(8, 128, 512)        # (B, T, C)

x.shape                             # torch.Size([8, 128, 512])
x.view(8, 128, 8, 64)               # split C into 8 heads of 64 -> (8, 128, 8, 64); needs contiguous memory
x.reshape(-1, 512)                  # -1 means "infer": (1024, 512); copies if needed
x.transpose(1, 2)                   # swap dims 1 and 2 -> (8, 512, 128)
x.permute(0, 2, 1)                  # same thing, general reordering
x.unsqueeze(1)                      # insert size-1 dim at 1 -> (8, 1, 128, 512)
x.unsqueeze(1).squeeze(1)           # remove it again -> (8, 128, 512)
x.mean(dim=1)                       # average over T -> (8, 512)
x.mean(dim=1, keepdim=True)         # keep it as size 1 -> (8, 1, 512)
torch.cat([x, x], dim=-1)           # join along last dim -> (8, 128, 1024)
torch.stack([x, x], dim=0)          # new leading dim -> (2, 8, 128, 512)
torch.einsum('btc,cd->btd', x, torch.randn(512, 64))  # named-index matmul -> (8, 128, 64)
```

`view` vs `reshape`: `view` never copies and fails if memory is not contiguous (for example after `transpose`). `reshape` copies when it must. Code often writes `x.transpose(1, 2).contiguous().view(...)`.

## Annotate shapes in comments

Professional code does this, and you should too:

```python
import torch
import torch.nn as nn

class MLP(nn.Module):
    def __init__(self, d_in=784, d_hidden=256, n_classes=10):
        super().__init__()
        self.fc1 = nn.Linear(d_in, d_hidden)      # weight: (256, 784)
        self.fc2 = nn.Linear(d_hidden, n_classes) # weight: (10, 256)

    def forward(self, x):                         # x: (N, 1, 28, 28)
        x = x.flatten(1)                          # (N, 784)
        h = torch.relu(self.fc1(x))               # (N, 256)
        return self.fc2(h)                        # (N, 10) logits
```

## Try it

```python
import torch, torch.nn as nn
model = nn.Sequential(nn.Flatten(), nn.Linear(784, 256), nn.ReLU(), nn.Linear(256, 10))
x = torch.randn(64, 1, 28, 28)
for layer in model:                 # nn.Sequential is iterable
    x = layer(x)
    print(f"{layer.__class__.__name__:10s} {tuple(x.shape)}")
```

Then deliberately break it: change `nn.Linear(784, 256)` to `nn.Linear(780, 256)` and read the error. It will say `mat1 and mat2 shapes cannot be multiplied (64x784 and 780x256)`. Learn to read that message: the first is your input, the second is the layer's `W.T`.

## Pitfalls

- Forgetting the batch dimension when testing on one example: use `x.unsqueeze(0)` to make `(1, ...)`.
- Reducing over the wrong `dim`: `softmax(logits, dim=0)` normalises across the batch instead of across classes.
- Silent broadcasting: `(N,)` minus `(N, 1)` gives `(N, N)`, not an error. Common in loss code with targets.
- Using `view` after `transpose` without `.contiguous()`.

### Interview angle

Interviewers hand you a snippet and ask "what is the shape of `out`?" or "where is the bug?". Talk through each line. A classic trap: `nn.Linear(in, out).weight.shape` is `(out, in)`, not `(in, out)`.

### Check yourself
- What is the shape of `nn.Linear(784, 256).weight`? :: (256, 784), i.e. (out_features, in_features).
- Input (64, 1, 28, 28) goes through Flatten and Linear(784, 10). Output shape? :: (64, 10).
- What does `(8, 128, 512) @ (512, 64)` produce? :: (8, 128, 64); leading dims are treated as batch.
- Difference between `view` and `reshape`? :: `view` never copies and needs contiguous memory; `reshape` copies if necessary.
- What does `x.mean(dim=1)` do to a (B, T, C) tensor? :: Averages over T, giving (B, C).

### Flashcards
- Batch dimension :: The leading axis `N` holding independent examples processed together.
- Batched Linear layer :: `Y = X @ W.T + b` with X (N, in), W (out, in), b (out,) broadcast over rows.
- PyTorch image layout :: Channels-first `(N, C, H, W)`.
- Transformer activation layout :: `(B, T, C)`: batch, sequence length, embedding width.
- `unsqueeze(d)` / `squeeze(d)` :: Insert / remove a size-1 dimension at position d.
- `keepdim=True` :: Keeps the reduced dimension with size 1 so the result still broadcasts against the input.
- `.contiguous()` :: Copies a tensor into row-major memory so `view` works (needed after transpose/permute).
- Matmul shape rule :: `(..., a, b) @ (b, c) -> (..., a, c)`; inner dims must match.

# Backpropagation by hand on a tiny network
<!-- mins: 13 | tags: deep-learning, backprop, chain-rule, gradients -->

## The problem

Gradient descent needs `∂L/∂w` for every weight `w`. A real network has millions of weights. Deriving a formula for each by hand is impossible, and computing each one separately (perturb `w`, re-run the network) would cost one forward pass per weight.

Backpropagation computes **all** gradients in one backward pass costing about the same as one or two forward passes. It is just the chain rule, organised cleverly.

## The computation graph

Write the forward pass as a graph of tiny operations. Each node knows only its own **local derivative**: how its output changes when one input changes.

Our network: one input, one ReLU hidden unit, one linear output, squared error loss.

```text
x ---\
      (*) -- m1 --(+)-- z1 --[relu]-- h ---\
w1 --/            |                         (*) -- m2 --(+)-- y_hat --[(.-y)^2]-- L
            b1 ---/                   w2 --/            |
                                                  b2 ---/
```

Equations:

```text
z1    = w1 * x + b1
h     = relu(z1)
y_hat = w2 * h + b2
L     = (y_hat - y)^2
```

## Forward pass with numbers

Values: `x = 2`, `y = 1`, `w1 = 0.5`, `b1 = 0`, `w2 = 2`, `b2 = -0.5`.

```text
z1    = 0.5 * 2 + 0       = 1.0
h     = relu(1.0)         = 1.0
y_hat = 2 * 1.0 + (-0.5)  = 1.5
L     = (1.5 - 1)^2       = 0.25
```

Store every intermediate value. The backward pass needs them.

## Local derivatives (memorise these patterns)

| Node | Output | Local derivatives |
|---|---|---|
| add | `a + b` | `∂/∂a = 1`, `∂/∂b = 1` (passes gradient through unchanged) |
| multiply | `a * b` | `∂/∂a = b`, `∂/∂b = a` (swaps the other input in) |
| relu | `relu(a)` | `1` if `a > 0` else `0` (a gate) |
| square error | `(a - y)^2` | `2(a - y)` |

## Backward pass with numbers

Start at the loss with `∂L/∂L = 1`. Walk the graph right to left. At each node: **upstream gradient × local derivative = downstream gradient**.

```text
∂L/∂y_hat = 2 * (y_hat - y)            = 2 * 0.5      = 1.0

y_hat = w2*h + b2:
∂L/∂b2    = ∂L/∂y_hat * 1              = 1.0
∂L/∂w2    = ∂L/∂y_hat * h              = 1.0 * 1.0    = 1.0
∂L/∂h     = ∂L/∂y_hat * w2             = 1.0 * 2      = 2.0

h = relu(z1), z1 = 1 > 0 so the gate is open:
∂L/∂z1    = ∂L/∂h * 1                  = 2.0

z1 = w1*x + b1:
∂L/∂b1    = ∂L/∂z1 * 1                 = 2.0
∂L/∂w1    = ∂L/∂z1 * x                 = 2.0 * 2      = 4.0
```

Every gradient used only the upstream gradient and a stored forward value. Nothing was recomputed. That reuse is why backprop is efficient.

## One gradient-descent step

Learning rate 0.01: `w = w - 0.01 * ∂L/∂w`.

```text
w1 = 0.5  - 0.01*4.0 = 0.46
b1 = 0    - 0.01*2.0 = -0.02
w2 = 2    - 0.01*1.0 = 1.99
b2 = -0.5 - 0.01*1.0 = -0.51
```

New forward pass: `z1 = 0.46*2 - 0.02 = 0.90`, `h = 0.90`, `y_hat = 1.99*0.90 - 0.51 = 1.281`, `L = 0.281^2 ≈ 0.079`. The loss fell from 0.25 to 0.079.

Try learning rate 0.05 instead: the new loss is about 0.331, **higher** than before. The step overshot. This is the learning rate trade-off in miniature.

## Why the gate matters

If `z1` had been negative, ReLU's local derivative would be 0. Then `∂L/∂z1 = 0`, and `w1`, `b1` get zero gradient: that hidden unit does not learn from this example. Many such zeros is the dead-ReLU problem.

## Two rules for real graphs

1. **Fan-out sums gradients.** If a value feeds two nodes, its gradient is the **sum** of the gradients from both. (Multivariable chain rule.) This is why autograd engines use `grad +=`, not `grad =`.
2. **Order matters.** A node's gradient is complete only after all nodes that use it have sent their gradient back. Processing nodes in reverse topological order guarantees this.

## Vector form (what frameworks do)

For a batched Linear layer `Y = X @ W.T + b` with upstream gradient `dY` of shape `(N, out)`:

```text
dX = dY @ W          (N, out) @ (out, in)  -> (N, in)
dW = dY.T @ X        (out, N) @ (N, in)    -> (out, in)   same shape as W
db = dY.sum(dim=0)   sum over the batch    -> (out,)
```

Sanity rule: a gradient always has the same shape as the thing it is the gradient of. If you are unsure of a transpose, pick the one that makes the shapes work.

## Verify with PyTorch

```python
import torch
x, y = torch.tensor(2.0), torch.tensor(1.0)
w1 = torch.tensor(0.5, requires_grad=True)   # track gradients for parameters
b1 = torch.tensor(0.0, requires_grad=True)
w2 = torch.tensor(2.0, requires_grad=True)
b2 = torch.tensor(-0.5, requires_grad=True)

h = torch.relu(w1 * x + b1)                  # forward pass builds the graph
y_hat = w2 * h + b2
L = (y_hat - y) ** 2
L.backward()                                 # backward pass fills .grad
print(L.item(), w1.grad.item(), b1.grad.item(), w2.grad.item(), b2.grad.item())
# 0.25 4.0 2.0 1.0 1.0
```

## Try it

Change `b1` to `-1.5` so that `z1 = -0.5`. Predict all four gradients before running. (Answer: `w1` and `b1` get 0, `w2` gets 0 because `h = 0`, and `b2` gets `2*(-0.5 - 1) = -3`.)

## Pitfalls

- Thinking backprop is a learning algorithm. It only computes gradients; the optimiser (SGD, Adam) does the learning.
- Forgetting that gradients accumulate on fan-out.
- Confusing `∂L/∂h` (gradient w.r.t. an activation, used to continue backward) with `∂L/∂w` (gradient w.r.t. a parameter, used for the update).

### Interview angle

"Explain backpropagation" is near-certain. Say: forward pass caches intermediates; backward pass starts with `∂L/∂L = 1` and applies the chain rule in reverse topological order, multiplying upstream gradient by each node's local derivative; gradients sum at fan-out; cost is about the same as a forward pass. Follow-up: "why reverse mode and not forward mode?" One scalar loss, many parameters: reverse mode gets all gradients in one pass.

### Check yourself
- What is the local derivative of `a * b` with respect to `a`? :: `b` (the other input).
- In the example, why is `∂L/∂w1 = 4`? :: `∂L/∂z1 = 2` (upstream) times local derivative `x = 2`.
- What happens to gradients when a value is used in two places? :: They are summed (accumulated) from both uses.
- Gradient of `Y = X @ W.T + b` with respect to `W`, given `dY`? :: `dW = dY.T @ X`, shape (out, in).
- Is backpropagation an optimiser? :: No. It only computes gradients; an optimiser like SGD or Adam uses them to update weights.

### Flashcards
- Backpropagation :: Reverse-mode chain rule over the computation graph: upstream gradient × local derivative, in reverse topological order.
- Add node gradient :: Passes upstream gradient unchanged to both inputs.
- Multiply node gradient :: Each input gets upstream gradient times the other input.
- ReLU node gradient :: Upstream gradient if input > 0, else 0.
- Gradient at fan-out :: Sum of gradients from all consumers (hence `grad +=`).
- Linear layer backward :: `dX = dY @ W`, `dW = dY.T @ X`, `db = dY.sum(0)`.
- Shape rule for gradients :: `∂L/∂T` always has the same shape as `T`.
- Why backprop is efficient :: Reuses cached forward values and upstream gradients; all gradients for ~1-2x forward cost.

# Build an autograd engine from scratch
<!-- mins: 15 | tags: deep-learning, autograd, micrograd, backprop -->

## The problem

`loss.backward()` feels like magic. It is not. This lesson builds the whole mechanism in about 60 lines of Python, closely following Andrej Karpathy's **micrograd** (github.com/karpathy/micrograd; his video "The spelled-out intro to neural networks and backpropagation" walks through it). After this, PyTorch's autograd is just the same idea on tensors, in C++ and CUDA.

## The design

Wrap every number in a `Value` object that remembers:

- `data`: the number itself
- `grad`: `∂L/∂(this value)`, filled in by the backward pass
- `_prev`: the Values it was computed from (its children in the graph)
- `_backward`: a closure that pushes this node's `grad` into its children using the local derivative

Overloading `+`, `*` and friends builds the graph automatically as you write ordinary arithmetic. This is exactly how PyTorch records operations on tensors with `requires_grad=True`.

## The engine

```python
import math, random

class Value:
    def __init__(self, data, _children=(), _op=''):
        self.data = data                  # the scalar value
        self.grad = 0.0                   # dL/dself, starts at 0
        self._backward = lambda: None     # leaf nodes have nothing to propagate
        self._prev = set(_children)       # nodes this one was computed from
        self._op = _op                    # op name, for debugging

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)  # allow v + 2
        out = Value(self.data + other.data, (self, other), '+')
        def _backward():
            self.grad += out.grad         # local derivative of a+b w.r.t. a is 1
            other.grad += out.grad        # += because a value may be used many times
        out._backward = _backward
        return out

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), '*')
        def _backward():
            self.grad += other.data * out.grad   # d(a*b)/da = b
            other.grad += self.data * out.grad   # d(a*b)/db = a
        out._backward = _backward
        return out

    def __pow__(self, k):                 # k is a plain int/float
        out = Value(self.data ** k, (self,), f'**{k}')
        def _backward():
            self.grad += k * self.data ** (k - 1) * out.grad  # power rule
        out._backward = _backward
        return out

    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), 'tanh')
        def _backward():
            self.grad += (1 - t ** 2) * out.grad  # d tanh(a)/da = 1 - tanh(a)^2
        out._backward = _backward
        return out

    def relu(self):
        out = Value(max(0.0, self.data), (self,), 'relu')
        def _backward():
            self.grad += (out.data > 0) * out.grad  # gate: 1 if active else 0
        out._backward = _backward
        return out

    def backward(self):
        topo, visited = [], set()
        def build(v):                     # depth-first topological sort
            if v not in visited:
                visited.add(v)
                for child in v._prev:
                    build(child)
                topo.append(v)            # v is appended after all its inputs
        build(self)
        self.grad = 1.0                   # dL/dL = 1
        for v in reversed(topo):          # outputs before inputs
            v._backward()

    # derived operations, built from the ones above
    def __neg__(self): return self * -1
    def __sub__(self, other): return self + (-other)
    def __radd__(self, other): return self + other      # for 2 + v and sum()
    def __rsub__(self, other): return other + (-self)
    def __rmul__(self, other): return self * other      # for 2 * v
    def __truediv__(self, other): return self * other ** -1
    def __repr__(self): return f"Value(data={self.data:.4f}, grad={self.grad:.4f})"
```

Each operation does two things: computes the forward value now, and stores a closure that knows how to do its piece of the chain rule later.

## Check it on the previous lesson's network

```python
x, w1, b1 = Value(2.0), Value(0.5), Value(0.0)
w2, b2 = Value(2.0), Value(-0.5)
h = (w1 * x + b1).relu()
y_hat = w2 * h + b2
loss = (y_hat - 1.0) ** 2
loss.backward()
print(loss)        # Value(data=0.2500, grad=1.0000)
print(w1, b1)      # grads 4.0 and 2.0, matching the hand calculation
print(w2, b2)      # grads 1.0 and 1.0
```

And the fan-out rule: `a = Value(3.0); b = a * a; b.backward()` gives `a.grad = 6.0`. Both inputs of the multiply are `a`, each contributes `3.0`, and `+=` sums them. With `=` instead of `+=` you would get the wrong answer 3.0.

## A neural network library on top

```python
class Neuron:
    def __init__(self, nin, nonlin=True):
        self.w = [Value(random.uniform(-1, 1)) for _ in range(nin)]  # one weight per input
        self.b = Value(0.0)
        self.nonlin = nonlin
    def __call__(self, x):
        act = sum((wi * xi for wi, xi in zip(self.w, x)), self.b)   # w · x + b
        return act.tanh() if self.nonlin else act
    def parameters(self):
        return self.w + [self.b]

class Layer:
    def __init__(self, nin, nout, **kwargs):
        self.neurons = [Neuron(nin, **kwargs) for _ in range(nout)]
    def __call__(self, x):
        out = [n(x) for n in self.neurons]
        return out[0] if len(out) == 1 else out
    def parameters(self):
        return [p for n in self.neurons for p in n.parameters()]

class MLP:
    def __init__(self, nin, nouts):
        sizes = [nin] + nouts
        self.layers = [Layer(sizes[i], sizes[i + 1], nonlin=(i != len(nouts) - 1))
                       for i in range(len(nouts))]   # last layer is linear
    def __call__(self, x):
        for layer in self.layers:
            x = layer(x)
        return x
    def parameters(self):
        return [p for layer in self.layers for p in layer.parameters()]
```

## Train it

```python
random.seed(0)
xs = [[2.0, 3.0, -1.0], [3.0, -1.0, 0.5], [0.5, 1.0, 1.0], [1.0, 1.0, -1.0]]
ys = [1.0, -1.0, -1.0, 1.0]                     # targets
model = MLP(3, [4, 4, 1])                       # 3 inputs, two hidden layers of 4, 1 output
print(len(model.parameters()))                  # 41 = (3*4+4) + (4*4+4) + (4*1+1)

for step in range(100):
    preds = [model(x) for x in xs]                          # 1. forward
    loss = sum((p - y) ** 2 for p, y in zip(preds, ys))     # 2. loss (sum of squared errors)
    for p in model.parameters():
        p.grad = 0.0                                        # 3. zero old gradients
    loss.backward()                                         # 4. backward
    for p in model.parameters():
        p.data -= 0.05 * p.grad                             # 5. SGD update
    if step % 20 == 0:
        print(step, round(loss.data, 4))

print([round(model(x).data, 3) for x in xs])   # close to [1, -1, -1, 1]
```

The loss drops from about 3.5 to nearly 0 within a few dozen steps. Exact numbers depend on the random seed.

## Map to PyTorch

| micrograd | PyTorch |
|---|---|
| `Value` (one scalar) | `torch.Tensor` with `requires_grad=True` (whole arrays) |
| `_prev`, `_backward` | `tensor.grad_fn` and its `next_functions` |
| `p.grad = 0.0` | `optimizer.zero_grad()` |
| `loss.backward()` | `loss.backward()` |
| `p.data -= lr * p.grad` | `optimizer.step()` |
| `MLP.parameters()` | `nn.Module.parameters()` |

The five-step loop (forward, loss, zero grads, backward, update) is identical in every PyTorch training script you will ever read.

## Try it

1. Paste the engine and training code into Colab and run it.
2. Remove the `p.grad = 0.0` line. Gradients now accumulate across steps; watch training become unstable. This is the bug behind forgetting `optimizer.zero_grad()`.
3. Add a `sigmoid` method (`s = 1/(1+exp(-x))`, local derivative `s*(1-s)`) and check its gradient against PyTorch.

## Pitfalls

- Using `=` instead of `+=` in `_backward`: breaks any value used more than once.
- Forgetting to reset gradients between steps.
- Calling `backward()` twice on the same graph in PyTorch: by default the graph's saved values are freed after the first call (`retain_graph=True` keeps them).

### Interview angle

"Implement autograd for scalars" is a realistic ML-engineer coding question. Key points to state: each op records its inputs and a local-gradient closure; backward does a topological sort and runs closures in reverse; gradients accumulate with `+=`.

### Check yourself
- What four things does a micrograd `Value` store? :: `data`, `grad`, `_prev` (input nodes) and `_backward` (closure applying the local chain-rule step).
- Why does `backward()` topologically sort the graph? :: So each node's gradient is complete (all consumers processed) before it propagates to its inputs.
- For `b = a * a` with a = 3, what is `a.grad` and why? :: 6: each of the two uses contributes 3, and `+=` sums them.
- What are the five steps of a training iteration? :: Forward, compute loss, zero gradients, backward, update parameters.

### Flashcards
- micrograd :: Karpathy's tiny scalar autograd engine (~100 lines) that mirrors how PyTorch autograd works.
- `_backward` closure :: Stored per operation; multiplies `out.grad` by the local derivative and adds it into the inputs' grads.
- Topological sort in backward :: Orders nodes so every node is processed after all nodes that depend on it (in reverse).
- Seed gradient :: `loss.grad = 1.0` before propagating backwards.
- tanh local derivative :: `1 - tanh(a)^2`.
- Why zero gradients each step :: `.grad` accumulates with `+=`; without zeroing, old gradients leak into new updates.
- PyTorch equivalent of `_prev`/`_backward` :: `tensor.grad_fn` and its `next_functions`.

# Optimisers: SGD, momentum, Adam and learning-rate schedules
<!-- mins: 14 | tags: deep-learning, optimisers, adam, learning-rate -->

## The problem

Backprop gives you the gradient. The optimiser decides how to turn that gradient into a weight update. Plain gradient descent on the full dataset is too slow for millions of examples, oscillates in narrow valleys, and treats every parameter the same. Modern optimisers fix each of these.

## SGD and mini-batches

Full-batch gradient descent computes the gradient over the whole dataset for every step. With a million images that is one step per full pass.

**Stochastic gradient descent (SGD)** estimates the gradient from a random **mini-batch** (typically 32 to 4096 examples):

```text
g = gradient of mean loss over the mini-batch
w = w - lr * g
```

The estimate is noisy but unbiased, and you get thousands of updates per pass. The noise even helps escape sharp minima. One pass through the data is an **epoch**; one update is a **step** or **iteration**.

"SGD" in papers and in `torch.optim.SGD` almost always means mini-batch SGD.

## Momentum

Picture a long narrow valley. The gradient points mostly across the valley (steep walls), so SGD zig-zags and crawls along the floor.

Momentum keeps a running velocity:

```text
v = beta * v + g          (beta typically 0.9)
w = w - lr * v
```

Components that flip sign each step (the zig-zag) cancel out in `v`. Components that point the same way every step add up. With a constant gradient `g = 1` and `beta = 0.9`: `v = 1, 1.9, 2.71, 3.44, ...` approaching `1 / (1 - 0.9) = 10`. Momentum can speed consistent directions up to 10x.

## RMSProp: per-parameter step sizes

Some parameters get huge gradients, others tiny ones (rare words in an embedding table, for instance). One learning rate cannot suit both. RMSProp divides by a running average of the squared gradient:

```text
s = beta * s + (1 - beta) * g^2      (beta typically 0.99)
w = w - lr * g / (sqrt(s) + eps)
```

Parameters with large gradients get smaller steps; parameters with small gradients get larger ones.

## Adam = momentum + RMSProp + bias correction

Adam (Kingma and Ba, 2014) is the default optimiser for most deep learning:

```text
m = beta1 * m + (1 - beta1) * g         first moment (momentum),   beta1 = 0.9
v = beta2 * v + (1 - beta2) * g^2       second moment (RMSProp),   beta2 = 0.999
m_hat = m / (1 - beta1^t)               bias correction: m, v start at 0
v_hat = v / (1 - beta2^t)
w = w - lr * m_hat / (sqrt(v_hat) + eps)
```

Worked first step (`t = 1`) with `g = 0.5`:

```text
m = 0.1 * 0.5 = 0.05            v = 0.001 * 0.25 = 0.00025
m_hat = 0.05 / 0.1 = 0.5        v_hat = 0.00025 / 0.001 = 0.25
step = lr * 0.5 / sqrt(0.25) = lr * 1.0
```

Without bias correction, `m` and `v` would be tiny at the start and the update would be badly scaled. Notice that Adam's step is roughly `lr` in size regardless of the gradient's magnitude. That is why Adam's learning rate (around `1e-3` or `3e-4`) means "approximate step size per parameter".

Cost: Adam stores two extra numbers (`m`, `v`) per parameter, tripling optimiser memory versus plain SGD.

## AdamW: decoupled weight decay

Weight decay shrinks weights towards zero to regularise. In SGD, adding `lambda * w` to the gradient (L2 regularisation) is the same as decay. In Adam it is not: the added term gets divided by `sqrt(v_hat)`, so heavily-updated weights are barely decayed.

AdamW (Loshchilov and Hutter, 2017) applies the decay directly to the weights, outside the adaptive scaling:

```text
w = w - lr * (m_hat / (sqrt(v_hat) + eps) + lambda * w)
```

AdamW with `weight_decay` around 0.01 to 0.1 is the standard choice for transformers.

## Learning-rate schedules

The best learning rate changes during training: large early to make progress, small late to settle into a minimum.

- **Step decay**: multiply by 0.1 at fixed epochs (classic ResNet recipe).
- **Warmup**: increase linearly from ~0 to the peak over the first few hundred or thousand steps. Early on, Adam's `v` estimates are poor and weights are random; big steps can blow up training. Warmup is essential for transformers.
- **Cosine decay**: after warmup, `lr_t = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * t / T))`. At `t = 0` this gives `lr_max`, at `t = T/2` the midpoint, at `t = T` `lr_min`.

```text
lr
 ^       ___
 |      /   '--.
 |     /        '-.
 |    /            '-.
 |   /                '--.
 |  /                     '---.___
 +---------------------------------> step
  warmup       cosine decay
```

## Gradient clipping

A single bad batch can produce a huge gradient and wreck the weights. **Clipping by global norm** rescales all gradients together if their combined L2 norm exceeds a threshold:

```text
norm = sqrt(sum of squares of every gradient element)
if norm > max_norm: every grad *= max_norm / norm
```

Example: gradients `[3, 4]` have norm 5. With `max_norm = 1` they become `[0.6, 0.8]`: same direction, length 1. Standard for RNNs and transformers (`max_norm = 1.0` is common).

## In PyTorch

```python
import math
import torch
import torch.nn as nn

model = nn.Linear(10, 1)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4, betas=(0.9, 0.999), weight_decay=0.01)

warmup, total = 100, 1000
def lr_lambda(step):                        # returns a multiplier on the base lr
    if step < warmup:
        return (step + 1) / warmup          # linear warmup
    progress = (step - warmup) / (total - warmup)
    return 0.5 * (1 + math.cos(math.pi * progress))  # cosine decay to 0
sched = torch.optim.lr_scheduler.LambdaLR(opt, lr_lambda)

for step in range(total):
    x, y = torch.randn(32, 10), torch.randn(32, 1)    # fake mini-batch
    loss = nn.functional.mse_loss(model(x), y)
    opt.zero_grad()                                   # clear old grads
    loss.backward()                                   # compute new grads
    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)  # clip AFTER backward, BEFORE step
    opt.step()                                        # apply AdamW update
    sched.step()                                      # advance the schedule once per step
```

Other one-liners you will see: `torch.optim.SGD(params, lr=0.1, momentum=0.9, nesterov=True)`, `CosineAnnealingLR`, `OneCycleLR`.

## Try it

Plot the schedule: collect `sched.get_last_lr()[0]` each step into a list and plot with matplotlib. Then swap AdamW for `SGD(lr=3e-4)` and compare how fast the loss falls.

## Pitfalls

- Calling `sched.step()` before `opt.step()` (PyTorch warns; the first lr is skipped).
- Clipping before `backward()` (nothing to clip) or after `step()` (too late).
- Using `Adam(weight_decay=...)` and expecting AdamW behaviour. They differ.
- Re-using a learning rate across optimisers: good SGD learning rates (0.1) are far too large for Adam.

### Interview angle

"Explain Adam" is very common: say momentum on the gradient, per-parameter scaling by RMS of past gradients, bias correction because the averages start at zero. Follow-ups: "Adam vs AdamW?" (decoupled decay), "Why warmup?" (unreliable early statistics and large early gradients), "Adam's memory cost?" (two extra states per parameter).

### Check yourself
- Why does momentum help in a narrow valley? :: Oscillating gradient components cancel in the running average while consistent components accumulate.
- Why does Adam need bias correction? :: `m` and `v` start at 0, so early averages are biased towards 0; dividing by `1 - beta^t` fixes the scale.
- What is the difference between Adam with L2 and AdamW? :: AdamW applies weight decay directly to weights, not through the adaptive gradient scaling, so all weights decay uniformly.
- Gradients [3, 4], max_norm 1: what after clipping? :: [0.6, 0.8].
- Where does gradient clipping go in the loop? :: After `loss.backward()` and before `optimizer.step()`.

### Flashcards
- Mini-batch SGD :: Update with the gradient of the loss on a random batch: `w -= lr * g`; epoch = one pass over the data, step = one update.
- Momentum :: `v = beta*v + g; w -= lr*v`; smooths oscillation, accelerates consistent directions.
- RMSProp :: Divide the step by the running RMS of past gradients: per-parameter adaptive learning rate.
- Adam :: Momentum (m) + RMSProp (v) + bias correction; defaults beta1=0.9, beta2=0.999.
- AdamW :: Adam with decoupled weight decay `w -= lr*lambda*w`; standard for transformers.
- Warmup :: Linearly ramp the learning rate up over early steps to avoid instability.
- Cosine schedule :: `lr_min + 0.5(lr_max - lr_min)(1 + cos(pi t/T))`.
- Gradient clipping by norm :: If total grad norm > max_norm, scale all grads by max_norm/norm.

# Weight initialisation and normalisation layers
<!-- mins: 14 | tags: deep-learning, initialisation, batchnorm, layernorm, rmsnorm -->

## The problem

Signals in a deep network are multiplied by a weight matrix at every layer. If each layer scales the signal up a little, after 50 layers it explodes to infinity. If each scales it down a little, it vanishes to zero. Gradients flowing backwards suffer the same fate.

Two tools keep the signal at a healthy scale: careful **initialisation** (start well) and **normalisation layers** (stay well during training).

## Why random init, not zeros

If every weight starts at 0 (or any identical value), every neuron in a layer computes the same output and receives the same gradient. They stay identical forever: 256 neurons behave like 1. Random init **breaks symmetry**.

## Variance arithmetic

For one neuron `z = sum of n_in terms w_i * x_i`, with independent zero-mean weights and inputs:

```text
Var(z) = n_in * Var(w) * Var(x)
```

To keep `Var(z) = Var(x)` we need `Var(w) = 1 / n_in`. Weights with std 1 and `n_in = 512` would multiply the variance by 512 each layer.

## Xavier (Glorot) and He (Kaiming)

- **Xavier/Glorot** (2010), for tanh/sigmoid: `Var(w) = 2 / (n_in + n_out)`. A compromise that keeps both forward activations and backward gradients stable.
- **He/Kaiming** (2015), for ReLU: `Var(w) = 2 / n_in`. ReLU zeroes half the inputs, halving the variance, so we double to compensate.

For `n_in = 512` and ReLU, He init gives std `sqrt(2/512) = 0.0625`.

PyTorch's `nn.Linear` and `nn.Conv2d` default to a Kaiming-uniform variant with bound `1 / sqrt(fan_in)`. That is reasonable for most models, so you rarely need to set init by hand. Transformer code (GPT-2, LLaMA) often uses a plain normal with std 0.02, and scales down the init of residual output projections.

## Try it: watch signals explode and vanish

```python
import torch
torch.manual_seed(0)
x = torch.randn(1000, 512)                       # 1000 inputs with unit variance
for name, std in [("std=1", 1.0), ("std=0.01", 0.01), ("He", (2 / 512) ** 0.5)]:
    h = x
    for _ in range(50):                          # 50 Linear+ReLU layers, no bias
        W = torch.randn(512, 512) * std
        h = torch.relu(h @ W)
    print(name, h.std().item())
# std=1    -> inf or nan (exploded)
# std=0.01 -> 0.0 (vanished)
# He       -> stays of order 1
```

## Normalisation layers: the idea

Even with good init, the distribution of each layer's inputs drifts as earlier layers' weights change. Normalisation layers re-standardise activations inside the network on every forward pass, then let the model rescale with learned parameters.

General form:

```text
x_hat = (x - mean) / sqrt(var + eps)
y = gamma * x_hat + beta         gamma, beta learned, one per feature
```

The difference between variants is **which numbers the mean and variance are computed over**.

## BatchNorm (2015)

Normalises each feature **across the batch**. For activations `(N, D)`, compute the mean and variance of each column over the `N` rows. For conv activations `(N, C, H, W)`, per channel over `N, H, W`.

```text
          feature1 feature2 feature3
example1     .        .        .
example2     .        .        .     <- BatchNorm: stats down each column
example3     .        .        .
```

Consequences:

- Behaviour depends on the batch. Small batches (below ~16) give noisy statistics.
- At inference there may be one example, so BatchNorm keeps **running averages** of mean and variance during training and uses them in `model.eval()`. Forgetting `eval()` is a classic bug.
- Dominant in CNNs (ResNet). Allows higher learning rates and faster training.

## LayerNorm (2016)

Normalises each example **across its features**. No dependence on other examples, identical in training and inference.

Example on one vector `x = [1, 2, 3, 6]`:

```text
mean = 3,  deviations = [-2, -1, 0, 3]
var  = (4 + 1 + 0 + 9) / 4 = 3.5,  std = 1.871
x_hat = [-1.069, -0.535, 0.000, 1.604]
```

Standard in transformers and RNNs, where batch statistics across variable-length sequences make little sense.

## RMSNorm (2019)

LayerNorm without the mean subtraction and without `beta`:

```text
rms = sqrt(mean(x^2) + eps)
y = gamma * x / rms
```

Same `x = [1, 2, 3, 6]`: mean of squares `= (1 + 4 + 9 + 36) / 4 = 12.5`, rms `= 3.536`, output `[0.283, 0.566, 0.849, 1.697]`. Cheaper and works as well in practice. Used by LLaMA, Mistral, Gemma.

## Comparison

| | BatchNorm | LayerNorm | RMSNorm |
|---|---|---|---|
| Stats over | batch (per feature) | features (per example) | features (per example), no mean |
| Train vs eval differ | yes (running stats) | no | no |
| Batch-size sensitive | yes | no | no |
| Learned params | gamma, beta | gamma, beta | gamma only |
| Typical home | CNNs | transformers (BERT, GPT-2) | modern LLMs |

## In PyTorch

```python
import torch
import torch.nn as nn

x = torch.tensor([[1., 2., 3., 6.]])           # (1, 4): one example, 4 features
print(nn.LayerNorm(4)(x))                      # [[-1.069, -0.535, 0.000, 1.604]]
print(nn.RMSNorm(4)(x))                        # PyTorch >= 2.4: [[0.283, 0.566, 0.849, 1.697]]

bn = nn.BatchNorm1d(4)                         # one gamma/beta + running stats per feature
xb = torch.randn(32, 4) * 5 + 3                # batch of 32
print(bn(xb).mean(0), bn(xb).std(0))           # ~0 and ~1 per feature in train mode
bn.eval()                                      # now uses running_mean / running_var
print(bn.running_mean)                         # moved 10% of the way toward the batch mean per call

class RMSNorm(nn.Module):                      # what you will see in LLaMA code
    def __init__(self, d, eps=1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(d))     # gamma
    def forward(self, x):                             # x: (..., d)
        rms = x.pow(2).mean(-1, keepdim=True).add(self.eps).sqrt()
        return self.weight * x / rms
```

## Pitfalls

- Zero init for all weights (symmetry never breaks). Zero init for biases is fine.
- Running BatchNorm evaluation in train mode: predictions change with batch composition.
- BatchNorm with batch size 1 or 2: statistics are meaningless; use GroupNorm or LayerNorm.
- Normalising over the wrong axis in hand-written code (check the `dim`).

### Interview angle

"BatchNorm vs LayerNorm, and why do transformers use LayerNorm?" LayerNorm is per-example, independent of batch size and sequence padding, identical at train and test time. Follow-ups: "What does BatchNorm do at inference?" (running statistics) and "Why He init for ReLU?" (ReLU halves variance, so double it).

### Check yourself
- Why not initialise all weights to zero? :: All neurons in a layer stay identical (same outputs, same gradients), so the layer acts as one neuron.
- What is He initialisation and when is it used? :: `Var(w) = 2 / n_in`, for ReLU networks, compensating for ReLU zeroing half the signal.
- Over which axis does BatchNorm compute statistics for an (N, D) input? Over which does LayerNorm? :: BatchNorm: over N for each feature. LayerNorm: over D for each example.
- Apply LayerNorm (no gamma/beta) to [1, 2, 3, 6]. :: Mean 3, std 1.871, result about [-1.069, -0.535, 0, 1.604].
- What does RMSNorm drop compared with LayerNorm? :: The mean subtraction and the beta bias.

### Flashcards
- Symmetry breaking :: Random init makes neurons differ so they learn different features.
- Variance rule :: `Var(z) = n_in * Var(w) * Var(x)`; keep it ~1 by scaling `Var(w)` with 1/n_in.
- Xavier/Glorot init :: `Var(w) = 2/(n_in + n_out)`; for tanh/sigmoid.
- He/Kaiming init :: `Var(w) = 2/n_in`; for ReLU.
- BatchNorm :: Normalise each feature across the batch; running stats at eval; batch-size dependent; CNNs.
- LayerNorm :: Normalise each example across its features; same in train/eval; transformers.
- RMSNorm :: `gamma * x / sqrt(mean(x^2) + eps)`; no mean subtraction; LLaMA-family.
- BatchNorm eval bug :: Forgetting `model.eval()` makes BatchNorm use batch stats at inference.

# Regularisation in deep learning
<!-- mins: 12 | tags: deep-learning, regularisation, dropout, weight-decay, augmentation -->

## The problem

Deep networks have enough parameters to memorise the training set, including its noise. A model at 100% training accuracy and 70% validation accuracy has **overfit**. Regularisation is anything that reduces the gap between training and validation performance without just making the model weaker.

From classic ML you know L2 regularisation and the bias-variance trade-off. Deep learning adds a few specific tools.

## Dropout

During training, each activation is zeroed independently with probability `p` (commonly 0.1 to 0.5). Every forward pass uses a different random "thinned" network.

Why it works:

- Neurons cannot rely on specific other neurons being present, so they learn redundant, robust features (less co-adaptation).
- It approximates averaging an ensemble of exponentially many sub-networks that share weights.

**Inverted dropout** (what PyTorch does) scales the kept activations by `1 / (1 - p)` during training so the expected value is unchanged. Then at inference dropout does nothing.

Example, `p = 0.5`, input `[1, 2, 3, 4]`, random keep-mask `[1, 0, 1, 0]`:

```text
training:  [1, 0, 3, 0] * (1 / 0.5) = [2, 0, 6, 0]
eval:      [1, 2, 3, 4]              (identity)
```

The expected training value of each element equals the eval value: for element 1, `0.5 * 2 + 0.5 * 0 = 1`.

## Weight decay

Add a penalty `(lambda / 2) * sum(w^2)` to the loss. Its gradient is `lambda * w`, so each step shrinks every weight a little:

```text
w = w - lr * (g + lambda * w) = (1 - lr * lambda) * w - lr * g
```

Smaller weights mean smoother functions that are less able to fit noise. In PyTorch this is the optimiser's `weight_decay` argument. With Adam, use **AdamW** (previous lesson). Biases and normalisation `gamma`/`beta` are usually excluded from decay in transformer training.

## Data augmentation

The most effective regulariser for vision. Create new training examples by transforming existing ones in ways that do not change the label: random crops, horizontal flips, small rotations, colour jitter. The model sees a slightly different image each epoch.

The transformations encode **prior knowledge**: a flipped cat is still a cat. But a flipped "6" might be read as something else, and a vertically flipped street scene is unrealistic. Choose augmentations that match reality.

Stronger modern augmentations: **Mixup** (blend two images and their labels), **CutMix** (paste a patch from one image into another), **RandAugment**. Text and audio have their own (token masking, time stretching, SpecAugment).

```python
from torchvision import transforms

train_tfm = transforms.Compose([
    transforms.RandomResizedCrop(224),        # random crop + resize: scale/position invariance
    transforms.RandomHorizontalFlip(),        # 50% chance mirror
    transforms.ColorJitter(0.2, 0.2, 0.2),    # brightness/contrast/saturation noise
    transforms.ToTensor(),                    # PIL (H,W,C) uint8 -> tensor (C,H,W) float in [0,1]
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),  # ImageNet mean/std
])
val_tfm = transforms.Compose([                # NO random augmentation at validation
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])
```

## Early stopping

Track validation loss each epoch. When it stops improving for `patience` epochs, stop and restore the best checkpoint. Simple and almost free.

```python
import copy

best_val, best_state, patience, bad = float('inf'), None, 5, 0
for epoch in range(100):
    train_one_epoch(model)                    # your training function
    val = evaluate(model)                     # returns validation loss
    if val < best_val:
        best_val, bad = val, 0
        best_state = copy.deepcopy(model.state_dict())   # snapshot the best weights
    else:
        bad += 1
        if bad >= patience:
            break
model.load_state_dict(best_state)             # roll back to the best epoch
```

## Other regularisers you will meet

- **Label smoothing**: targets become e.g. 0.9 for the true class and spread 0.1 over the rest, discouraging over-confident logits. `nn.CrossEntropyLoss(label_smoothing=0.1)`.
- **Batch normalisation** has a mild regularising effect from batch noise.
- **Stochastic depth / DropPath**: randomly skip whole residual blocks during training (vision transformers, ConvNeXt).
- **More data**: always the best regulariser if you can get it.

## Putting dropout in a model

```python
import torch
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(784, 512), nn.ReLU(), nn.Dropout(p=0.3),   # dropout after the activation
    nn.Linear(512, 10),                                  # no dropout on the output logits
)
x = torch.randn(1, 784)
model.train()
print(model(x)[0, :3], model(x)[0, :3])    # differ: different dropout masks
model.eval()
print(model(x)[0, :3], model(x)[0, :3])    # identical: dropout disabled
```

## Try it

Run the last snippet. Then train any small model on 1,000 MNIST images with and without `nn.Dropout(0.5)` and compare the gap between training and validation accuracy.

## Pitfalls

- Forgetting `model.eval()` at test time: dropout keeps zeroing activations, predictions are noisy and worse.
- Augmenting the validation or test set with random transforms.
- Applying dropout and heavy weight decay to a model that is **underfitting**. Regularise only when there is a train/val gap.
- Very large dropout in modern large models: big LLM pre-training runs often use dropout 0, relying on huge data instead.

### Interview angle

"How does dropout work, and what changes at test time?" Mention inverted scaling by `1/(1-p)` in training and identity at eval. Follow-up: "How would you reduce overfitting?" Give an ordered list: more data or augmentation, weight decay, dropout, early stopping, smaller model, and check for train/val leakage.

### Check yourself
- Dropout p=0.5 on [1, 2, 3, 4] with mask [1, 0, 1, 0]: training output? :: [2, 0, 6, 0] (kept values scaled by 1/(1-p) = 2).
- What does dropout do in eval mode? :: Nothing; it is the identity.
- What is the gradient contribution of an L2 penalty `(lambda/2) * sum(w^2)`? :: `lambda * w`, shrinking each weight toward zero each step.
- Why must validation transforms be deterministic? :: Validation must measure the model on fixed, realistic inputs; random augmentation makes the metric noisy and unrepresentative.
- What is early stopping? :: Stop training when validation loss has not improved for `patience` epochs and restore the best checkpoint.

### Flashcards
- Overfitting signal :: Training loss keeps falling while validation loss rises.
- Dropout :: Randomly zero activations with probability p during training; prevents co-adaptation; ensemble-like.
- Inverted dropout :: Scale kept activations by 1/(1-p) at train time so eval needs no change.
- Weight decay :: Shrink weights each step (`w *= 1 - lr*lambda`); L2 regularisation; use AdamW with Adam.
- Data augmentation :: Label-preserving random transforms (crop, flip, jitter) that enlarge the effective dataset.
- Mixup / CutMix :: Blend two images (or paste patches) and mix their labels proportionally.
- Label smoothing :: Soften one-hot targets (e.g. 0.9/0.1 spread) to reduce over-confidence.
- Early stopping :: Halt when validation stops improving; keep the best weights.

# PyTorch 1: tensors, broadcasting and autograd
<!-- mins: 14 | tags: pytorch, tensors, broadcasting, autograd -->

## The problem

Everything so far could be written in NumPy plus hand-written gradients. PyTorch gives you two things on top: tensors that run on GPUs, and **autograd**, which is the micrograd engine from two lessons ago extended to whole arrays. This lesson covers the tensor API and autograd; the next covers models and training.

## What a tensor is

A tensor is an n-dimensional array with a `dtype` and a `device`. Internally (C++ analogy) it is a pointer to a flat block of storage plus a **shape** and **strides** (how many elements to skip per step along each dimension). Many operations (`transpose`, slicing, `view`) just create new shape/stride metadata over the same storage: no copy.

```python
import torch
import numpy as np

a = torch.tensor([1, 2, 3])               # from a Python list; ints -> dtype int64
b = torch.tensor([1.0, 2.0, 3.0])         # floats -> dtype float32 (the default)
z = torch.zeros(2, 3)                     # shape (2, 3) of 0.0
r = torch.randn(2, 3)                     # standard normal samples
s = torch.arange(6).reshape(2, 3)         # [[0,1,2],[3,4,5]]
n = torch.from_numpy(np.ones(3))          # shares memory with the NumPy array (float64!)
back = r.numpy()                          # CPU tensor -> NumPy, shares memory

print(s.shape, s.dtype, s.device)         # torch.Size([2, 3]) torch.int64 cpu
print(s.stride())                         # (3, 1): next row = skip 3, next column = skip 1
print(s.t().stride())                     # (1, 3): transpose just swaps strides
```

## dtype and device

| dtype | bytes | use |
|---|---|---|
| `torch.float32` | 4 | default for weights and activations |
| `torch.float16` / `torch.bfloat16` | 2 | mixed-precision training, inference |
| `torch.int64` (`long`) | 8 | class labels, token ids, indices |
| `torch.bool` | 1 | masks |

Convert with `.float()`, `.long()`, `.half()` or `.to(torch.bfloat16)`. Move between devices with `.to("cuda")`, `.cuda()`, `.cpu()`.

Operations require all tensors on the **same device**, and most require compatible dtypes. The two most common runtime errors are "Expected all tensors to be on the same device" and "expected scalar type Long but found Float" (usually labels with the wrong dtype).

## Operations

```python
x = torch.tensor([[1., 2.], [3., 4.]])
y = torch.tensor([[10., 20.], [30., 40.]])

x + y, x * y               # elementwise add, multiply
x @ y                      # matrix multiply: [[70, 100], [150, 220]]
x.sum(), x.sum(dim=0)      # tensor(10.), tensor([4., 6.]) (sum down the rows)
x.mean(dim=1)              # tensor([1.5, 3.5])
x.max(dim=1)               # values tensor([2., 4.]), indices tensor([1, 1])
x.argmax(dim=1)            # tensor([1, 1]): the predicted class pattern
x[0], x[:, 1]              # row 0, column 1
x[x > 2]                   # boolean mask -> tensor([3., 4.])
x.clamp(min=2)             # [[2, 2], [3, 4]]
x.add_(1)                  # trailing underscore = in-place, modifies x
```

Remember `dim=k` means "the operation runs **along** dimension k, and k disappears".

## Broadcasting

When two tensors have different shapes, PyTorch (like NumPy) stretches size-1 dimensions without copying memory. Rules, comparing shapes **from the right**:

1. Dimensions match if they are equal or one of them is 1.
2. A missing leading dimension counts as 1.
3. The result takes the larger size in each dimension.

| A | B | Result |
|---|---|---|
| (2, 3) | (3,) | (2, 3): B is added to every row |
| (3, 1) | (1, 4) | (3, 4): outer-product-like grid |
| (64, 10) | (64, 1) | (64, 10): per-row scalar |
| (2, 3) | (2,) | error: 3 vs 2 on the right |
| (64,) | (64, 1) | (64, 64): silent bug, not an error |

```python
col = torch.tensor([[0.], [10.], [20.]])  # (3, 1)
row = torch.tensor([[1., 2., 3., 4.]])     # (1, 4)
print(col + row)                           # (3, 4): [[1,2,3,4],[11,...],[21,...]]
```

A common use: normalising each row, `x / x.sum(dim=1, keepdim=True)`. Without `keepdim=True`, `(N, C) / (N,)` would fail or broadcast the wrong way.

## Autograd

Set `requires_grad=True` on a tensor and PyTorch records every operation on it into a graph. Call `.backward()` on a scalar result and gradients land in `.grad` of every leaf tensor that requires grad.

Worked example: `y = x^2 + 3x` at `x = 2`. By hand: `dy/dx = 2x + 3 = 7`.

```python
x = torch.tensor(2.0, requires_grad=True)   # a leaf tensor we want gradients for
y = x ** 2 + 3 * x                          # y = 10, graph recorded
print(y.grad_fn)                            # <AddBackward0>: the last op in the graph
y.backward()                                # dy/dx computed via chain rule
print(x.grad)                               # tensor(7.)

y = x ** 2 + 3 * x
y.backward()
print(x.grad)                               # tensor(14.): ACCUMULATED, not replaced
x.grad.zero_()                              # this is what optimizer.zero_grad() does
```

With tensors, `backward()` needs a scalar (a loss). For a weight matrix `W`, `W.grad` has the same shape as `W`.

## Linear regression with autograd

```python
torch.manual_seed(0)
X = torch.randn(100, 3)                        # 100 examples, 3 features
true_w = torch.tensor([2.0, -1.0, 0.5])
y = X @ true_w + 0.1 * torch.randn(100)        # targets with noise

w = torch.zeros(3, requires_grad=True)         # parameters to learn
b = torch.zeros(1, requires_grad=True)
lr = 0.1
for step in range(200):
    pred = X @ w + b                           # (100,3) @ (3,) -> (100,), + b broadcasts
    loss = ((pred - y) ** 2).mean()            # MSE, a scalar
    loss.backward()                            # fills w.grad, b.grad
    with torch.no_grad():                      # updates must not be recorded in the graph
        w -= lr * w.grad
        b -= lr * b.grad
        w.grad.zero_(); b.grad.zero_()
print(w)                                       # close to [2.0, -1.0, 0.5]
```

## Turning autograd off

- `with torch.no_grad():` no graph is built inside. Use for evaluation and manual updates. Saves memory and time.
- `with torch.inference_mode():` a stricter, faster version for pure inference.
- `t.detach()` returns a tensor sharing data but cut from the graph. Use when you want a value without gradients flowing through it (logging, targets, stop-gradient).
- `loss.item()` converts a one-element tensor to a Python float. Use it for logging; accumulating `total += loss` keeps every graph alive and leaks memory.

## Try it

Run all the snippets in Colab. Then compute by hand and check with autograd: `f = (a * b + a).sum()` with `a = [1., 2.]`, `b = [3., 4.]`. (Answer: `a.grad = b + 1 = [4, 5]`, `b.grad = a = [1, 2]`.)

## Pitfalls

- Forgetting gradients accumulate.
- In-place modification of a tensor needed for backward (error: "one of the variables needed for gradient computation has been modified by an inplace operation").
- `torch.from_numpy` gives float64; models expect float32. Call `.float()`.
- Calling `.numpy()` on a CUDA tensor or a tensor that requires grad: use `t.detach().cpu().numpy()`.

### Interview angle

Expect "what does `requires_grad` / `no_grad` / `detach` do?" and broadcasting puzzles like "what is the shape of `a - b` for (64,) and (64, 1)?" (64, 64). Also: "why does `.grad` accumulate?" (to support fan-out and gradient accumulation across micro-batches).

### Check yourself
- Default dtype of `torch.tensor([1, 2])` and of `torch.tensor([1.0, 2.0])`? :: int64 and float32.
- Shape of (3, 1) + (1, 4)? Of (64,) - (64, 1)? :: (3, 4) and (64, 64) (the second is a classic silent bug).
- `x = 2`, `y = x**2 + 3x`; after `y.backward()` twice without zeroing, what is `x.grad`? :: 14 (7 + 7, gradients accumulate).
- When do you use `torch.no_grad()`? :: Evaluation/inference and manual parameter updates, to avoid building a graph.
- How do you get a NumPy array from a CUDA tensor that requires grad? :: `t.detach().cpu().numpy()`.

### Flashcards
- Tensor internals :: Storage pointer + shape + strides + dtype + device; views share storage.
- Broadcasting rule :: Align shapes from the right; dims must be equal or 1; missing dims count as 1.
- `requires_grad=True` :: Tells autograd to record operations on this tensor so gradients can be computed.
- `.backward()` :: Runs reverse-mode autodiff from a scalar, accumulating into `.grad` of leaf tensors.
- `torch.no_grad()` :: Context where no graph is recorded; for eval and manual updates.
- `.detach()` :: Returns a tensor sharing data but disconnected from the autograd graph.
- `.item()` :: Converts a one-element tensor to a Python number; use for logging losses.
- Trailing underscore ops :: `add_`, `zero_`, `clamp_` modify the tensor in place.

# PyTorch 2: nn.Module, DataLoader and the training loop
<!-- mins: 15 | tags: pytorch, nn-module, dataloader, training-loop, mnist -->

## The problem

Hand-managing a list of weight tensors (as in the last lesson) does not scale to a ResNet with hundreds of tensors. PyTorch provides three abstractions: `nn.Module` to organise parameters, `Dataset`/`DataLoader` to feed batches, and `torch.optim` to update weights. Every PyTorch project you read is built from them.

## nn.Module

A model is a class that subclasses `nn.Module`. You create layers in `__init__` and describe the computation in `forward`.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class MLP(nn.Module):
    def __init__(self, d_in=784, d_hidden=256, n_classes=10, p_drop=0.2):
        super().__init__()                         # required: sets up parameter tracking
        self.fc1 = nn.Linear(d_in, d_hidden)       # assigning a Module registers it
        self.fc2 = nn.Linear(d_hidden, d_hidden)
        self.fc3 = nn.Linear(d_hidden, n_classes)
        self.drop = nn.Dropout(p_drop)

    def forward(self, x):                          # x: (N, 1, 28, 28)
        x = x.flatten(1)                           # (N, 784)
        x = self.drop(F.relu(self.fc1(x)))         # (N, 256)
        x = self.drop(F.relu(self.fc2(x)))         # (N, 256)
        return self.fc3(x)                         # (N, 10) raw logits

model = MLP()
logits = model(torch.randn(4, 1, 28, 28))          # call the module, not model.forward(...)
for name, p in model.named_parameters():
    print(name, tuple(p.shape))                    # fc1.weight (256, 784), fc1.bias (256,), ...
```

What `nn.Module` gives you:

- `parameters()` / `named_parameters()`: every `nn.Parameter` in this module and its children, found by walking attributes.
- `.to(device)`: moves all parameters and buffers.
- `.train()` / `.eval()`: flips a flag that Dropout and BatchNorm read.
- `state_dict()` / `load_state_dict()`: a dict of name -> tensor for saving and loading.
- `model(x)` calls `__call__`, which runs hooks and then `forward`. Always call the module itself.

`nn.functional` (`F`) has stateless versions (`F.relu`, `F.cross_entropy`). Layers with weights must be modules; stateless ops can be either.

Registration traps: submodules stored in a plain Python list are **invisible** to `parameters()`. Use `nn.ModuleList` or `nn.Sequential`. Non-trainable tensors that should move with the model (like BatchNorm's running mean or a causal mask) are registered with `self.register_buffer("name", tensor)`.

## Dataset and DataLoader

A `Dataset` answers two questions: how many examples (`__len__`) and give me example `i` (`__getitem__`). A `DataLoader` wraps it to shuffle, batch, and load in parallel worker processes.

```python
from torch.utils.data import Dataset, DataLoader

class TabularDataset(Dataset):
    def __init__(self, X, y):
        self.X = torch.as_tensor(X, dtype=torch.float32)   # features as float32
        self.y = torch.as_tensor(y, dtype=torch.long)      # class labels as int64
    def __len__(self):
        return len(self.X)
    def __getitem__(self, i):
        return self.X[i], self.y[i]                        # one (features, label) pair

ds = TabularDataset(torch.randn(1000, 20), torch.randint(0, 3, (1000,)))
dl = DataLoader(ds, batch_size=64, shuffle=True)           # shuffle training data every epoch
xb, yb = next(iter(dl))
print(xb.shape, yb.shape)                                  # (64, 20) and (64,): default collate stacks
```

Useful `DataLoader` arguments: `num_workers` (parallel loading processes), `pin_memory=True` (faster CPU-to-GPU copies), `drop_last=True` (avoid a tiny final batch).

## The canonical training loop

Memorise this. Every training script is a variation of it.

```python
for epoch in range(num_epochs):
    model.train()                          # enable dropout, BatchNorm batch stats
    for x, y in train_dl:
        x, y = x.to(device), y.to(device)  # data on the same device as the model
        logits = model(x)                  # 1. forward
        loss = loss_fn(logits, y)          # 2. loss (scalar)
        optimizer.zero_grad()              # 3. clear old gradients
        loss.backward()                    # 4. backprop: fill p.grad for all params
        optimizer.step()                   # 5. update parameters
    model.eval()                           # disable dropout, use running stats
    with torch.no_grad():                  # no graph during evaluation
        ...                                # compute validation metrics
```

`zero_grad()` may come first or right before `backward()`; what matters is that it happens once per step before `backward()`.

## Full MNIST example (runs on Colab CPU in a few minutes)

```python
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(0)

tfm = transforms.Compose([
    transforms.ToTensor(),                          # PIL image -> (1, 28, 28) float in [0, 1]
    transforms.Normalize((0.1307,), (0.3081,)),     # MNIST mean/std -> roughly zero-mean, unit-var
])
train_ds = datasets.MNIST("data", train=True, download=True, transform=tfm)   # 60,000 images
test_ds = datasets.MNIST("data", train=False, download=True, transform=tfm)   # 10,000 images
train_dl = DataLoader(train_ds, batch_size=128, shuffle=True, num_workers=2)
test_dl = DataLoader(test_ds, batch_size=1000)

model = MLP().to(device)                            # the MLP class defined above
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)
loss_fn = nn.CrossEntropyLoss()                     # takes logits (N, 10) and labels (N,)

def evaluate(model, dl):
    model.eval()
    correct, total, loss_sum = 0, 0, 0.0
    with torch.no_grad():
        for x, y in dl:
            x, y = x.to(device), y.to(device)
            logits = model(x)
            loss_sum += loss_fn(logits, y).item() * y.size(0)   # sum of per-example losses
            correct += (logits.argmax(dim=1) == y).sum().item() # predicted class = argmax logit
            total += y.size(0)
    return loss_sum / total, correct / total

for epoch in range(5):
    model.train()
    for x, y in train_dl:
        x, y = x.to(device), y.to(device)
        loss = loss_fn(model(x), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    val_loss, val_acc = evaluate(model, test_dl)
    print(f"epoch {epoch}  last batch loss {loss.item():.3f}  val loss {val_loss:.3f}  val acc {val_acc:.4f}")
```

Expect validation accuracy around 97-98% after 5 epochs. In a real project you would carve a validation split out of the training set and touch the test set only once at the end.

## Saving and loading

```python
torch.save(model.state_dict(), "mlp_mnist.pt")         # save weights only (recommended)

model2 = MLP().to(device)                              # rebuild the architecture in code
model2.load_state_dict(torch.load("mlp_mnist.pt", map_location=device))
model2.eval()                                          # do not forget before inference

checkpoint = {                                         # to resume training, save more
    "model": model.state_dict(),
    "optimizer": optimizer.state_dict(),               # Adam's m and v live here
    "epoch": epoch,
}
torch.save(checkpoint, "ckpt.pt")
```

Saving the whole model object with `torch.save(model)` pickles the class path and breaks when code moves. Prefer `state_dict`.

## Inference on one example

```python
img, label = test_ds[0]                     # img: (1, 28, 28)
with torch.no_grad():
    logits = model2(img.unsqueeze(0).to(device))   # add batch dim -> (1, 1, 28, 28)
    probs = logits.softmax(dim=-1)                  # softmax only for reporting probabilities
print(label, probs.argmax().item(), probs.max().item())
```

## Try it

Run the full example. Then: remove `model.eval()` from `evaluate` and see accuracy wobble between runs (dropout active). Replace AdamW with `SGD(lr=0.1, momentum=0.9)` and compare.

## Pitfalls

- Using a Python list for layers (parameters not registered, never trained, not moved to GPU).
- Forgetting `model.eval()` and `torch.no_grad()` in evaluation.
- Adding softmax in `forward` and then using `CrossEntropyLoss`.
- Labels as float or shape `(N, 1)`: `CrossEntropyLoss` wants int64 shape `(N,)`.
- Creating the optimizer before `model.to(device)` is fine for most optimizers today, but the safest convention is to move the model first.

### Interview angle

"Write a training loop in PyTorch" is common in ML-engineer screens. Narrate the five steps and mention `train()`/`eval()`, `no_grad()`, and device placement. A follow-up: "what does `model.eval()` change?" Only Dropout/BatchNorm-style behaviour; it does not disable gradients.

### Check yourself
- What are the five steps inside the training loop? :: Forward, compute loss, `optimizer.zero_grad()`, `loss.backward()`, `optimizer.step()`.
- What two methods must a custom `Dataset` implement? :: `__len__` and `__getitem__`.
- Does `model.eval()` turn off gradient computation? :: No. It switches Dropout/BatchNorm to inference behaviour; use `torch.no_grad()` to disable gradients.
- Why use `nn.ModuleList` instead of a Python list? :: Modules in a plain list are not registered, so their parameters are not returned by `parameters()` or moved by `.to()`.
- What does `CrossEntropyLoss` expect as inputs? :: Raw logits of shape (N, C) and int64 class indices of shape (N,).

### Flashcards
- `nn.Module` :: Base class for models: registers parameters/submodules, provides `.to`, `.train/.eval`, `state_dict`.
- `forward` vs `__call__` :: Define `forward`; call `model(x)` so hooks run.
- `nn.Parameter` :: A tensor registered as a trainable parameter of a module.
- `register_buffer` :: Registers a non-trainable tensor that moves with the model and is saved in `state_dict`.
- `DataLoader` :: Batches, shuffles and loads a Dataset in parallel workers.
- `state_dict` :: Ordered dict of parameter/buffer name -> tensor; the recommended way to save models.
- Resuming training checkpoint :: Save model, optimizer (and scheduler) state dicts plus epoch/step.
- `model.train()` / `model.eval()` :: Toggle training-time behaviour of Dropout and BatchNorm.

# Training on GPUs: devices, mixed precision and distributed training
<!-- mins: 15 | tags: pytorch, gpu, cuda, mixed-precision, distributed -->

## The problem

Training a modern model on a CPU would take years. GPUs run thousands of arithmetic operations in parallel and have very fast memory. But GPU memory is limited (16 to 80 GB per card) and moving data between CPU and GPU is slow. This lesson covers how to use one GPU well and how training scales across many.

## CUDA basics

CUDA is NVIDIA's platform for running code on its GPUs. PyTorch hides it: any tensor on device `"cuda"` runs its operations as GPU kernels.

```python
import torch

print(torch.cuda.is_available())               # True on a GPU runtime
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(torch.cuda.get_device_name(0))           # e.g. "Tesla T4" on Colab

model = model.to(device)                       # move parameters and buffers once
for x, y in train_dl:
    x = x.to(device, non_blocking=True)        # move each batch; async with pin_memory=True
    y = y.to(device, non_blocking=True)
    ...
```

Two facts that explain many surprises:

- **CUDA calls are asynchronous.** Python queues the kernel and moves on. To time GPU code correctly call `torch.cuda.synchronize()` before reading the clock. Calls like `.item()` or `print(tensor)` force a sync, so calling `.item()` every step slows training a little.
- **Host-to-device copies are slow** relative to GPU math. Move the model once, move each batch once, and never shuttle tensors back and forth inside the loop.

## Where GPU memory goes

For training with Adam in fp32, per parameter:

| Item | Bytes |
|---|---|
| Weight | 4 |
| Gradient | 4 |
| Adam `m` and `v` | 8 |
| **Total** | **16** |

A 1B-parameter model needs about 16 GB before counting **activations**: the intermediate values saved during the forward pass for use in backward. Activation memory grows linearly with batch size and sequence length and often dominates.

If you hit `CUDA out of memory`: reduce batch size, use mixed precision, use gradient accumulation, or use activation checkpointing (recompute activations in backward instead of storing them).

## Mixed precision

GPUs compute much faster in 16-bit formats (tensor cores) and 16-bit tensors take half the memory.

| Format | Exponent bits | Mantissa bits | Max value | Notes |
|---|---|---|---|---|
| fp32 | 8 | 23 | ~3.4e38 | default |
| fp16 | 5 | 10 | 65,504 | small range: gradients can underflow to 0 or overflow |
| bf16 | 8 | 7 | ~3.4e38 | fp32's range, less precision; no loss scaling needed (A100, H100, TPUs) |

**Mixed precision** runs most ops (matmuls, convolutions) in 16-bit while keeping master weights and sensitive ops (reductions, softmax, loss) in fp32. In PyTorch, `torch.autocast` picks the precision per op.

With fp16, small gradients underflow to zero. **Loss scaling** multiplies the loss by a large factor (say 65,536) before `backward()`, then divides the gradients by it before the update. `GradScaler` does this automatically and skips steps where gradients overflowed to inf.

```python
scaler = torch.amp.GradScaler("cuda")           # only needed for fp16

for x, y in train_dl:
    x, y = x.to(device), y.to(device)
    optimizer.zero_grad()
    with torch.autocast(device_type="cuda", dtype=torch.float16):  # forward in mixed precision
        logits = model(x)
        loss = loss_fn(logits, y)
    scaler.scale(loss).backward()               # backward on the scaled loss
    scaler.unscale_(optimizer)                  # unscale before clipping
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    scaler.step(optimizer)                      # skips the step if grads contain inf/nan
    scaler.update()                             # adjusts the scale factor

# with bf16 on supported GPUs: same autocast block with dtype=torch.bfloat16,
# then the plain loss.backward(); optimizer.step() - no scaler
```

## Batch size, memory and gradient accumulation

Suppose the recipe calls for batch size 256 but only 64 fit in memory. Run 4 micro-batches, let gradients accumulate (that is why `.grad` uses `+=`), then step once:

```python
accum_steps = 4
optimizer.zero_grad()
for i, (x, y) in enumerate(train_dl):           # each batch has 64 examples
    x, y = x.to(device), y.to(device)
    loss = loss_fn(model(x), y) / accum_steps   # divide so the sum equals the mean over 256
    loss.backward()                             # grads add up across micro-batches
    if (i + 1) % accum_steps == 0:
        optimizer.step()
        optimizer.zero_grad()
```

The result matches a true batch of 256 except for BatchNorm, which still sees batches of 64. If you change the effective batch size, the learning rate usually needs retuning (a rough rule for SGD is to scale it linearly with batch size).

## Distributed training overview

When one GPU is too slow or too small:

**Data parallel (DDP).** Every GPU holds a full copy of the model and processes a different slice of each batch. After `backward()`, gradients are averaged across GPUs with an **all-reduce**, so every copy takes the identical step. Simplest and most common. Requires the model to fit on one GPU.

**Fully sharded data parallel (FSDP, or DeepSpeed ZeRO).** Like DDP, but parameters, gradients and optimizer states are **sharded** across GPUs. Each GPU gathers the full weights of a layer only while computing it, then frees them. Lets you train models far larger than one GPU's memory.

**Tensor parallelism.** Split individual weight matrices across GPUs: each GPU computes part of each matmul (for example, half the columns). Needs very fast interconnect (NVLink) because GPUs communicate inside every layer.

**Pipeline parallelism.** Put different layers on different GPUs (layers 1-12 on GPU 0, 13-24 on GPU 1). Micro-batches flow through like an assembly line; idle time at the start and end is called the pipeline **bubble**.

Large LLM training combines all of them ("3D parallelism"). For reading code: DDP scripts are launched with `torchrun --nproc_per_node=8 train.py`, wrap the model in `DistributedDataParallel(model)`, and use a `DistributedSampler` so each process gets different data.

```python
# minimal DDP skeleton (launched with: torchrun --nproc_per_node=NUM_GPUS train.py)
import os, torch, torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

dist.init_process_group("nccl")                 # NCCL = NVIDIA's GPU communication library
rank = int(os.environ["LOCAL_RANK"])            # which GPU this process owns
torch.cuda.set_device(rank)
model = MLP().to(rank)
model = DDP(model, device_ids=[rank])           # gradients all-reduced during backward
# ... DataLoader with DistributedSampler, then the usual training loop ...
dist.destroy_process_group()
```

## Other speed levers

- `torch.compile(model)` (PyTorch 2.x) fuses operations into faster kernels.
- `torch.backends.cuda.matmul.allow_tf32 = True` uses TF32 tensor cores for fp32 matmuls on Ampere+ GPUs.
- Keep the GPU fed: `num_workers > 0` and `pin_memory=True` in the DataLoader. Watch utilisation with `nvidia-smi`.

## Try it

In Colab with a GPU runtime, time 100 steps of the MNIST MLP on CPU and GPU (call `torch.cuda.synchronize()` before stopping the timer). Then increase the hidden size to 4096 and compare again: GPUs shine as the matmuls grow.

## Pitfalls

- Model on GPU, data on CPU (device mismatch error).
- Calling `.item()` or `.cpu()` on every step for logging: forces syncs.
- Forgetting to divide the loss by `accum_steps`.
- Using fp16 without `GradScaler`: gradients underflow and training silently stalls.

### Interview angle

"How would you train a model that does not fit on one GPU?" Walk through: mixed precision and activation checkpointing first, then FSDP/ZeRO sharding, then tensor/pipeline parallelism. Also "DDP vs FSDP?" and "why bf16 over fp16?" (same range as fp32, no loss scaling).

### Check yourself
- Roughly how many bytes per parameter does fp32 Adam training need (excluding activations)? :: 16: 4 weight + 4 gradient + 8 for Adam's m and v.
- Why does fp16 training need a GradScaler but bf16 usually does not? :: fp16 has a narrow exponent range so small gradients underflow; bf16 has the same exponent range as fp32.
- How do you emulate batch size 256 with 64 fitting in memory? :: Gradient accumulation: 4 micro-batches, divide each loss by 4, call `backward()` each time, `step()` once.
- What does DDP synchronise between GPUs? :: Gradients, via all-reduce after backward, so each replica takes the same step.
- How does FSDP differ from DDP? :: FSDP shards parameters, gradients and optimizer states across GPUs instead of replicating them.

### Flashcards
- CUDA asynchrony :: Kernels are queued and return immediately; use `torch.cuda.synchronize()` when timing.
- Activation memory :: Forward intermediates saved for backward; scales with batch size and sequence length.
- Mixed precision :: 16-bit compute for most ops with fp32 master weights and sensitive ops; via `torch.autocast`; fp16 needs loss scaling (GradScaler) so small gradients do not underflow.
- bf16 vs fp16 :: bf16: 8 exponent bits (fp32 range), 7 mantissa; fp16: 5 exponent, 10 mantissa, max 65,504.
- Gradient accumulation :: Sum gradients over several micro-batches before one optimizer step.
- DDP :: Full model replica per GPU; all-reduce gradients; launched with `torchrun`.
- Tensor vs pipeline parallelism :: Tensor: split matrices within a layer across GPUs. Pipeline: split layers across GPUs with micro-batches.
- Activation checkpointing :: Recompute activations during backward instead of storing them, trading compute for memory.

# Debugging neural network training
<!-- mins: 13 | tags: deep-learning, debugging, training, monitoring -->

## The problem

Neural network bugs rarely crash. A wrong shape broadcasts silently, a missing `zero_grad()` still produces a loss curve, a bad learning rate gives a model that is merely mediocre. Karpathy's essay "A Recipe for Training Neural Networks" puts it well: neural net training fails silently. You need a systematic process, not guesswork.

## Step 0: check the loss at initialisation

Before training, compute the loss on one batch. You know what it should be.

For classification with `C` classes, a fresh network outputs roughly uniform probabilities `1/C`, so cross-entropy should be about `-ln(1/C) = ln(C)`:

- 10 classes: `ln(10) ≈ 2.303`
- 1000 classes: `ln(1000) ≈ 6.91`

If you see 25.0 at step 0, the logits are too large (bad init, missing normalisation of inputs, wrong output scaling). Fix that first.

## Step 1: overfit a single batch

Take one small batch (say 8 to 32 examples) and train on it alone for a few hundred steps. A working model and training loop must drive the loss to near zero and reach 100% accuracy on it.

```python
x, y = next(iter(train_dl))              # one fixed batch
x, y = x[:16].to(device), y[:16].to(device)
model.train()
for step in range(300):
    loss = loss_fn(model(x), y)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
    if step % 50 == 0:
        print(step, loss.item())         # should fall towards ~0
```

If it cannot overfit 16 examples, the bug is in the code (model, loss, labels, optimizer wiring), not in the data or hyperparameters. This one test catches most bugs. (Turn off dropout and augmentation for it.)

## Loss not decreasing: checklist

Work through roughly in this order:

1. **Labels and inputs line up.** Visualise a few batch examples with their labels right before `model(x)`. Shuffling inputs and labels separately is a real bug.
2. **Inputs are normalised.** Pixel values 0-255 instead of 0-1 or standardised will hurt.
3. **Loss function matches the output.** `CrossEntropyLoss` on logits with int64 labels; `BCEWithLogitsLoss` for binary/multi-label; no softmax/sigmoid applied beforehand.
4. **The loop is wired.** `zero_grad`, `backward`, `step` all called; the optimizer received `model.parameters()` of **this** model (not a re-created one).
5. **Gradients flow.** After `backward()`, print `p.grad.norm()` per parameter. `None` means the parameter is not in the graph (detached, frozen, or unused). Zeros mean dead units or a broken path.
6. **Learning rate.** Too high: loss explodes or oscillates. Too low: loss falls imperceptibly. Try values 10x apart.
7. **`model.train()` / `model.eval()`** set correctly.
8. **Data pipeline** is not the bottleneck or returning the same batch repeatedly.

```python
loss.backward()
for name, p in model.named_parameters():
    g = None if p.grad is None else p.grad.norm().item()
    print(f"{name:30s} grad_norm={g}")   # None = not connected; ~0 = vanishing; huge = exploding
```

## NaN or inf loss

Common causes:

- Learning rate too high: weights explode, then overflow.
- `log(0)` or division by zero in a hand-written loss. Use `F.cross_entropy`, `F.log_softmax`, `BCEWithLogitsLoss` instead of `log(softmax(x))` or `log(sigmoid(x))`. Add `eps` to denominators.
- fp16 overflow (values above 65,504) without a `GradScaler`; switch to bf16 or use the scaler.
- Bad data: a NaN in the input. Check with `torch.isfinite(x).all()`.
- Exploding gradients in RNNs or deep nets: add gradient clipping.

`torch.autograd.set_detect_anomaly(True)` makes backward raise an error at the operation that first produced a NaN, with a traceback. It is slow; use only while debugging.

## Learning-rate range test (LR finder)

Train for ~100 steps while increasing the learning rate exponentially from `1e-7` to `10`. Plot loss against learning rate (log scale). The loss is flat at first, falls, then blows up. Pick a learning rate roughly 10x below where the loss is lowest, inside the steep downward part.

```python
import copy, math

def lr_find(model, dl, loss_fn, lo=1e-7, hi=10.0, steps=100):
    saved = copy.deepcopy(model.state_dict())          # restore afterwards
    opt = torch.optim.AdamW(model.parameters(), lr=lo)
    mult = (hi / lo) ** (1 / steps)                    # exponential growth factor per step
    lrs, losses, lr, it = [], [], lo, iter(dl)
    for _ in range(steps):
        try:
            x, y = next(it)
        except StopIteration:
            it = iter(dl); x, y = next(it)
        x, y = x.to(device), y.to(device)
        loss = loss_fn(model(x), y)
        opt.zero_grad(); loss.backward(); opt.step()
        lrs.append(lr); losses.append(loss.item())
        if not math.isfinite(loss.item()) or loss.item() > 4 * min(losses):
            break                                      # diverged: stop the sweep
        lr *= mult
        for g in opt.param_groups:
            g["lr"] = lr                               # set the new lr on the optimizer
    model.load_state_dict(saved)
    return lrs, losses
```

## Reading training curves

```text
loss                                  loss
 |\                                    |\
 | \__ val                             | \  /\/\/\  noisy, spiky
 |  \ '--.__/''  <- val rises          |  \/      \/\
 |   \______ train                     |
 +----------------> steps              +----------------> steps
   overfitting                           lr too high / batch too small

loss                                  loss
 |------------- train and val high     |\
 |-------------                        | \_______  train and val plateau
 |                                     |          \___ drop after lr decay
 +----------------> steps              +----------------> steps
   underfitting / bug                    normal with step schedule
```

- Train down, val up: overfitting. Regularise, augment, early-stop.
- Both high and flat: underfitting or a bug. Bigger model, higher lr, train longer, run the checklist.
- Val loss far below train loss: dropout/augmentation active only in training (fine), or val leaks into train (not fine).
- Loss suddenly spikes then recovers: bad batch or lr too high; add clipping or warmup.

Also log: learning rate, gradient norm, and a task metric (accuracy, F1). Loss alone can hide problems.

## Monitoring tools

TensorBoard (built into PyTorch):

```python
from torch.utils.tensorboard import SummaryWriter
writer = SummaryWriter("runs/exp1")                          # log directory
global_step = 0
for epoch in range(num_epochs):
    for x, y in train_dl:
        ...                                                  # usual training step
        writer.add_scalar("train/loss", loss.item(), global_step)
        writer.add_scalar("lr", optimizer.param_groups[0]["lr"], global_step)
        global_step += 1
    writer.add_scalar("val/acc", val_acc, global_step)
writer.close()
# Colab: %load_ext tensorboard  then  %tensorboard --logdir runs
```

Weights and Biases (`wandb.init(project=...)`, `wandb.log({"loss": ...})`) does the same in the cloud and also tracks configs and compares runs. Whatever you use, log the config (hyperparameters, git commit, seed) with each run.

## Reproducibility

```python
import random, numpy as np, torch
def seed_everything(seed=0):
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
```

Full determinism on GPU also needs `torch.use_deterministic_algorithms(True)` and costs speed.

## Try it

Introduce bugs on purpose into the MNIST script and observe the symptoms: remove `zero_grad()`, set lr to 10, multiply inputs by 255, shuffle the labels with `y = y[torch.randperm(len(y))]`. The last one is educational: training loss still falls slowly (memorisation) while validation stays at 10%.

### Interview angle

"Your loss is not decreasing; what do you do?" Answer with the process: check initial loss, overfit one batch, inspect data and labels, check gradients, sweep the learning rate, then look at curves. "Your loss went NaN" is the other classic: lr, log/div by zero, fp16 overflow, bad data, exploding gradients.

### Check yourself
- What should the initial cross-entropy be for 10 balanced classes? :: About ln(10) ≈ 2.303.
- Why overfit a single batch first? :: If the model cannot drive loss to ~0 on a handful of examples, there is a bug in the code, independent of data or hyperparameters.
- A parameter has `p.grad is None` after backward. What does it mean? :: It is not connected to the loss in the graph (unused, detached, or frozen).
- Name four causes of NaN loss. :: Too-high learning rate, log(0)/division by zero, fp16 overflow, NaNs in the input data (also exploding gradients).
- Training loss falls, validation loss rises. Diagnosis? :: Overfitting.

### Flashcards
- Initial loss sanity check :: Cross-entropy at init should be ~ln(C) for C classes.
- Overfit one batch :: Train on ~16 examples; failure to reach ~0 loss means a code bug.
- `set_detect_anomaly(True)` :: Makes autograd raise at the op that first produced NaN/inf; slow, debug only.
- LR range test :: Exponentially increase lr over ~100 steps; choose ~10x below the loss minimum.
- Stable log-probabilities :: Use `F.log_softmax` / `cross_entropy` / `BCEWithLogitsLoss`, not log(softmax) or log(sigmoid).
- Gradient-norm logging :: Print `p.grad.norm()` per parameter to find disconnected, vanishing or exploding parts.
- Underfitting curve :: Both train and val loss high and flat.
- Seeding :: Set Python, NumPy and torch (CPU and CUDA) seeds for reproducible runs.

# Convolutional neural networks
<!-- mins: 15 | tags: deep-learning, cnn, convolution, resnet -->

## The problem

Feed a 224x224x3 image to a Linear layer with 1000 hidden units: that is about 150 million weights in one layer. It also ignores structure: a cat in the top-left corner and the same cat in the bottom-right look completely different to it, so it must learn "cat" separately for every position.

Images have two properties to exploit:

- **Locality**: nearby pixels are related; useful patterns (edges, textures) are small.
- **Translation equivariance**: a pattern means the same thing wherever it appears.

A convolution builds both in: a small filter of weights slides across the image, using the **same weights at every position**.

## Convolution by hand

Input 4x4, kernel 3x3 (a vertical-edge detector), stride 1, no padding.

```text
input X                kernel K
1  2  0  1             1  0 -1
0  1  3  1             1  0 -1
2  1  0  0             1  0 -1
1  0  1  2
```

Place the kernel on the top-left 3x3 patch, multiply elementwise, sum:

```text
patch rows 0-2, cols 0-2:
1*1 + 2*0 + 0*(-1) =  1
0*1 + 1*0 + 3*(-1) = -3
2*1 + 1*0 + 0*(-1) =  2
sum                =  0     -> output[0][0]
```

Slide one column right (cols 1-3): rows give `2-1 = 1`, `1-1 = 0`, `1-0 = 1`, sum = 2.
Slide down (rows 1-3, cols 0-2): `0-3 = -3`, `2-0 = 2`, `1-1 = 0`, sum = -1.
Rows 1-3, cols 1-3: `1-1 = 0`, `1-0 = 1`, `0-2 = -2`, sum = -1.

```text
output (2x2)
 0   2
-1  -1
```

Each output value says how strongly the "left side bright, right side dark" pattern appears at that location. In a CNN the kernel values are **learned**, not hand-set. (Technically deep learning "convolution" is cross-correlation, the kernel is not flipped; it makes no difference when the kernel is learned.)

## Channels and filters

Real inputs have channels (RGB = 3). A filter spans **all** input channels: shape `(C_in, k, k)`. It produces one output channel (a **feature map**). A conv layer has `C_out` filters, so its weight shape is `(C_out, C_in, k, k)`.

Parameters: `C_out * (C_in * k * k + 1)`. For `nn.Conv2d(3, 64, 3)`: `64 * (27 + 1) = 1,792`. Compare with 150 million for the Linear layer.

## Stride, padding and the shape formula

- **Padding** `p`: add `p` rows/columns of zeros around the border so edges get processed and size can be preserved.
- **Stride** `s`: move the kernel `s` pixels at a time; stride 2 halves the size.

```text
out = floor((n + 2p - k) / s) + 1
```

Examples on `n = 32`:

| k | p | s | out |
|---|---|---|---|
| 3 | 0 | 1 | 30 |
| 3 | 1 | 1 | 32 ("same" padding) |
| 3 | 1 | 2 | 16 |
| 7 | 3 | 2 | 16 (ResNet stem) |

Our hand example: `(4 + 0 - 3) / 1 + 1 = 2`.

## Pooling

**Max pooling** 2x2 with stride 2 takes the maximum of each 2x2 block, halving height and width. It has no parameters and gives a little translation invariance. Max-pooling our 2x2 output gives `2`.

**Global average pooling** averages each whole feature map to one number: `(N, C, H, W) -> (N, C)`. Modern CNNs use it before the final Linear layer instead of flattening.

## Receptive field

The receptive field of a unit is the region of the input that can affect it. One 3x3 conv: 3x3. Two stacked: 5x5. Three: 7x7. In general `n` stacked 3x3 stride-1 convs see `(2n + 1) x (2n + 1)`. Pooling and stride make it grow much faster. Deep layers see the whole image, which is how they recognise whole objects.

Two 3x3 convs cover the same 5x5 area as one 5x5 conv with fewer parameters (`2 * 9 = 18` vs `25` per channel pair) and an extra non-linearity. This was VGG's insight.

## Shape trace of a small CNN

```python
import torch
import torch.nn as nn

class SmallCNN(nn.Module):
    def __init__(self, n_classes=10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),   # (N,1,28,28)  -> (N,32,28,28); 320 params
            nn.ReLU(),
            nn.MaxPool2d(2),                              # -> (N,32,14,14)
            nn.Conv2d(32, 64, kernel_size=3, padding=1),  # -> (N,64,14,14); 64*(32*9+1) = 18,496 params
            nn.ReLU(),
            nn.MaxPool2d(2),                              # -> (N,64,7,7)
        )
        self.head = nn.Sequential(
            nn.Flatten(),                                 # -> (N, 64*7*7) = (N, 3136)
            nn.Linear(64 * 7 * 7, 128), nn.ReLU(),        # -> (N,128)
            nn.Linear(128, n_classes),                    # -> (N,10) logits
        )
    def forward(self, x):
        return self.head(self.features(x))

print(SmallCNN()(torch.randn(8, 1, 28, 28)).shape)       # torch.Size([8, 10])
```

Swap this into the MNIST script from the PyTorch lesson: it reaches about 99% accuracy.

## Classic architectures

| Model | Year | Key idea | Size |
|---|---|---|---|
| LeNet-5 | 1998 | conv-pool-conv-pool-FC for digits | ~60K params |
| AlexNet | 2012 | deeper, ReLU, dropout, GPUs, data augmentation; won ImageNet by a wide margin | ~60M |
| VGG-16 | 2014 | only 3x3 convs, stacked deep; simple and uniform | ~138M |
| ResNet | 2015 | residual (skip) connections; trained 152 layers | ResNet-50 ~25.6M |

## ResNet and skip connections

Plain networks got **worse** past a certain depth, even on training data: a 56-layer plain net had higher training error than a 20-layer one. That is not overfitting; it is an optimisation failure (the "degradation problem").

ResNet's fix: each block learns a residual `F(x)` and adds the input back:

```text
x ----------------------------+
|                             |  identity shortcut
+-> conv-BN-ReLU-conv-BN = F(x)
                              |
                      y = relu(F(x) + x)
```

Why it works:

- If the best thing a block can do is nothing, it only needs `F(x) = 0`, which is easy (weights near zero). Learning an identity map through plain layers is hard.
- Gradients get a highway: `y = x + F(x)` gives `∂y/∂x = 1 + ∂F/∂x`, so the gradient reaching early layers always includes the direct term and does not vanish through depth.

When `F` changes the shape (stride 2 or more channels), the shortcut uses a 1x1 conv to match. Residual connections are now everywhere, including every transformer block.

## Try it

```python
import torch, torch.nn.functional as F
X = torch.tensor([[1., 2, 0, 1], [0, 1, 3, 1], [2, 1, 0, 0], [1, 0, 1, 2]]).view(1, 1, 4, 4)  # (N,C,H,W)
K = torch.tensor([[1., 0, -1]] * 3).view(1, 1, 3, 3)    # (C_out, C_in, k, k)
out = F.conv2d(X, K)                                      # stride 1, no padding
print(out)                                                # [[[[0., 2.], [-1., -1.]]]]
print(F.max_pool2d(out, 2))                               # [[[[2.]]]]
print(F.conv2d(X, K, padding=1).shape)                    # (1, 1, 4, 4): "same" size
```

## Pitfalls

- Mixing up `(N, C, H, W)` with `(N, H, W, C)`.
- Computing the flatten size wrong. Trick: pass a dummy tensor through `features` and print the shape, or use `nn.LazyLinear`.
- Forgetting that a 1x1 convolution is a per-pixel Linear layer across channels (useful for changing channel count cheaply).

### Interview angle

Expect the output-size formula, parameter counting for a conv layer, "why convolutions over fully connected layers for images?" (locality, weight sharing, equivariance, far fewer parameters) and "why do residual connections help?" (easy identity, gradient highway, solves degradation).

### Check yourself
- Output size for n=32, k=5, p=2, s=1? And k=3, p=1, s=2? :: 32 and 16 (from floor((n + 2p - k)/s) + 1).
- Parameters in `nn.Conv2d(16, 32, 3)`? :: 32 * (16*3*3 + 1) = 4,640.
- Receptive field of three stacked 3x3 stride-1 convs? :: 7x7.
- What problem did ResNet solve, and how? :: Degradation (deeper plain nets train worse); residual blocks `y = F(x) + x` make identity easy and give gradients a direct path.
- What does global average pooling do to a (N, 512, 7, 7) tensor? :: Averages each 7x7 map, giving (N, 512).

### Flashcards
- Convolution layer :: Slides learned `(C_in, k, k)` filters across the input; weight shape `(C_out, C_in, k, k)`.
- Conv output size :: `floor((n + 2p - k)/s) + 1`.
- Conv parameter count :: `C_out * (C_in * k * k + 1)`.
- Weight sharing :: Same filter weights used at every spatial position: few parameters, translation equivariance.
- Max pooling 2x2 :: Takes the max of each 2x2 block, halving H and W; no parameters.
- Receptive field :: Input region that influences a unit; n stacked 3x3 convs give (2n+1)x(2n+1).
- Residual connection :: `y = F(x) + x`; easy identity, gradient highway; enables very deep nets.
- 1x1 convolution :: Per-pixel linear map across channels; changes channel count cheaply.

# Transfer learning and fine-tuning pretrained models
<!-- mins: 12 | tags: deep-learning, transfer-learning, fine-tuning, torchvision, timm -->

## The problem

You need to classify 5 kinds of skin lesion and you have 2,000 labelled images. Training a ResNet from scratch on 2,000 images overfits badly. But a ResNet trained on ImageNet's 1.2 million images has already learned edges, textures, shapes and object parts. Those features are useful for almost any image task.

**Transfer learning**: start from a model pretrained on a large dataset and adapt it to your task. It is the default way to do deep learning in practice, for images, text (BERT, LLMs) and audio.

## Why it works

Early layers of a CNN learn generic features (edges, colour blobs, textures). Later layers learn more task-specific ones (dog faces, wheels). The final Linear layer maps features to the original 1000 ImageNet classes.

So: keep the feature extractor (the **backbone**), replace the final layer (the **head**) with one for your classes, and train.

## Two strategies

**Feature extraction.** Freeze the whole backbone; train only the new head. Fast, needs little data, hard to overfit.

**Fine-tuning.** Start from pretrained weights and train some or all layers, typically with a **smaller learning rate** for the pretrained parts so you do not destroy what they learned. Better accuracy when you have more data or your images differ from ImageNet (X-rays, satellite images).

| Your data size | Similar to pretraining data | Different from it |
|---|---|---|
| Small | Feature extraction | Feature extraction, maybe unfreeze the last block |
| Large | Fine-tune top layers or all | Fine-tune everything |

A common recipe: train the head with the backbone frozen for a few epochs, then unfreeze and fine-tune everything at a learning rate about 10x lower.

## With torchvision

```python
import torch
import torch.nn as nn
from torchvision.models import resnet18, ResNet18_Weights

weights = ResNet18_Weights.DEFAULT                # best available ImageNet weights
model = resnet18(weights=weights)                 # downloads pretrained parameters
preprocess = weights.transforms()                 # the exact resize/crop/normalise used in pretraining

print(model.fc)                                   # Linear(in_features=512, out_features=1000)

for p in model.parameters():                      # 1. freeze everything
    p.requires_grad = False

model.fc = nn.Linear(model.fc.in_features, 5)     # 2. new head: 512 -> 5; new params require grad

trainable = [p for p in model.parameters() if p.requires_grad]
print(sum(p.numel() for p in trainable))          # 2,565 = 512*5 + 5
optimizer = torch.optim.AdamW(trainable, lr=1e-3) # 3. optimise only the head
```

Then train with the usual loop. Use `preprocess` (or matching transforms plus augmentation) for your images. Using different normalisation from pretraining is a silent accuracy killer.

## Fine-tuning with discriminative learning rates

```python
for p in model.layer4.parameters():               # unfreeze the last residual stage
    p.requires_grad = True

optimizer = torch.optim.AdamW([
    {"params": model.layer4.parameters(), "lr": 1e-4},   # pretrained: small lr
    {"params": model.fc.parameters(),     "lr": 1e-3},   # new head: larger lr
], weight_decay=0.01)
```

Parameter groups let each part of the model have its own learning rate and weight decay. You will see this pattern in many fine-tuning scripts.

## The BatchNorm trap

Setting `requires_grad = False` stops weight updates, but BatchNorm's **running mean and variance** still update whenever the layer is in train mode. With small, unusual batches this silently corrupts the frozen backbone. When fully freezing a backbone, keep it in eval mode:

```python
model.train()                    # head (and dropout) in train mode
for m in model.modules():
    if isinstance(m, nn.BatchNorm2d):
        m.eval()                 # freeze running statistics too
```

## With timm

`timm` (PyTorch Image Models) has hundreds of pretrained vision models with one interface:

```python
import timm

model = timm.create_model("convnext_tiny", pretrained=True, num_classes=5)  # head replaced for you
cfg = timm.data.resolve_data_config({}, model=model)                        # input size, mean, std
transform = timm.data.create_transform(**cfg)                               # matching preprocessing
print(model.get_classifier())                                               # the new 5-way head
```

The same idea in NLP: `AutoModelForSequenceClassification.from_pretrained("bert-base-uncased", num_labels=5)` in Hugging Face Transformers loads a pretrained encoder and attaches a fresh classification head. LLM fine-tuning and parameter-efficient methods (LoRA) are covered in the GenAI track.

## Loading your own images

```python
from torchvision import datasets
from torch.utils.data import DataLoader

# folder layout: data/train/<class_name>/*.jpg, data/val/<class_name>/*.jpg
train_ds = datasets.ImageFolder("data/train", transform=preprocess)
val_ds = datasets.ImageFolder("data/val", transform=preprocess)
print(train_ds.classes)                            # class names from folder names, sorted
train_dl = DataLoader(train_ds, batch_size=32, shuffle=True, num_workers=2)
```

## Try it

In Colab: download a small dataset (for example torchvision's `Flowers102` or any folder of images), run feature extraction with ResNet-18 for 3 epochs, then unfreeze `layer4` and fine-tune 3 more epochs. Compare against the same architecture trained from scratch (`weights=None`).

## Pitfalls

- Forgetting to replace the head (model still outputs 1000 classes; the loss may even run if labels are below 1000).
- Wrong preprocessing (different mean/std or image size than pretraining).
- Fine-tuning everything with a large learning rate: "catastrophic forgetting" of pretrained features.
- Passing all parameters to the optimizer while frozen: harmless in PyTorch (parameters whose `.grad` is `None` are skipped), but passing only trainable ones is clearer and makes later unfreezing explicit.

### Interview angle

"You have 1,000 labelled images; how would you build a classifier?" Answer: pretrained backbone, new head, augmentation, feature extraction first then fine-tune with lower lr, validate carefully. Follow-up: "Which layers would you unfreeze first and why?" The last ones, because they are most task-specific.

### Check yourself
- Feature extraction vs fine-tuning? :: Feature extraction freezes the backbone and trains only the new head; fine-tuning also updates (some) pretrained weights, usually with a lower lr.
- How do you freeze a layer's weights in PyTorch? :: Set `requires_grad = False` on its parameters (and pass only trainable params to the optimizer).
- Why can BatchNorm still change in a "frozen" backbone? :: Running mean/var update in train mode regardless of `requires_grad`; put those BatchNorm layers in eval mode.
- How do you replace ResNet-18's head for 5 classes? :: `model.fc = nn.Linear(model.fc.in_features, 5)` (in_features is 512).
- Why use a lower learning rate for pretrained layers? :: To adapt them gently without destroying learned features (catastrophic forgetting).

### Flashcards
- Transfer learning :: Reuse a model pretrained on large data as the starting point for a new task.
- Backbone vs head :: Backbone extracts features (pretrained); head maps features to your task's outputs (new).
- Feature extraction :: Freeze backbone, train only the head.
- Fine-tuning :: Update pretrained weights too, with a smaller learning rate.
- Discriminative learning rates :: Optimizer parameter groups with lower lr for early/pretrained layers.
- `weights.transforms()` :: torchvision's preprocessing matching the pretrained weights.
- `timm.create_model(name, pretrained=True, num_classes=k)` :: Loads a pretrained vision model with a new k-class head.
- Frozen BatchNorm trap :: Running stats still update in train mode; call `.eval()` on frozen BN layers.

# Sequence models: RNNs, LSTMs and GRUs
<!-- mins: 14 | tags: deep-learning, rnn, lstm, gru, sequences -->

## The problem

Text, audio, time series and user event logs are **sequences** of variable length where order matters. An MLP takes a fixed-size input. You could pad every sentence to 100 words and flatten, but then the network learns "word at position 7" separately from "word at position 8", cannot handle length 101, and has no notion of order beyond position.

We want a model that reads one element at a time, carries a memory of what it has seen, and uses the **same weights at every step**: weight sharing across time, just as a CNN shares weights across space.

## The recurrent neural network (RNN)

At each step `t`, combine the new input `x_t` with the previous **hidden state** `h_{t-1}`:

```text
h_t = tanh(W_xh @ x_t + W_hh @ h_{t-1} + b)
y_t = W_hy @ h_t             (optional output at each step)
```

`h_0` is usually zeros. The hidden state is the network's running summary of the sequence so far.

Unrolled in time, an RNN is just a deep network with one layer per time step and **tied** weights:

```text
       x_1        x_2        x_3
        |          |          |
h_0 -> [RNN] -h1-> [RNN] -h2-> [RNN] -h3-> ...
        |          |          |
       y_1        y_2        y_3
(the same W_xh, W_hh, b in every box)
```

## A scalar example by hand

Scalar RNN with `w_x = 1`, `w_h = 0.5`, `b = 0`, input sequence `[1, 0, 0]`, `h_0 = 0`:

```text
h_1 = tanh(1*1 + 0.5*0)       = tanh(1.0)   = 0.762
h_2 = tanh(1*0 + 0.5*0.762)   = tanh(0.381) = 0.363
h_3 = tanh(1*0 + 0.5*0.363)   = tanh(0.182) = 0.180
```

The memory of the first input fades by roughly half every step. That foreshadows the main weakness.

## Backpropagation through time (BPTT)

To train, unroll the RNN over the sequence, compute the loss, and backprop through the unrolled graph. Because weights are shared, the gradient for `W_hh` is the **sum** of contributions from every time step (fan-out rule from the backprop lesson).

For long sequences, unrolling thousands of steps is expensive, so **truncated BPTT** backprops through only the last `k` steps (for example 64) while carrying the hidden state forward (detached) between chunks.

## Vanishing and exploding gradients through time

How does the loss at step `T` affect `h_1`? Chain rule through every step:

```text
∂h_T/∂h_1 = ∂h_T/∂h_{T-1} * ... * ∂h_2/∂h_1
each factor (scalar case) = w_h * tanh'(z_t),  and tanh' <= 1
```

With `w_h = 0.5`, after 50 steps the factor is at most `0.5^50 ≈ 8.9e-16`: gradients vanish and the RNN cannot learn dependencies far back in time. With large `w_h` (or in matrix form, largest singular value above 1) gradients can **explode** instead. Exploding is fixed with gradient clipping; vanishing needs an architectural fix.

## LSTM: a protected memory lane

The Long Short-Term Memory (Hochreiter and Schmidhuber, 1997) adds a **cell state** `c_t` that is updated mostly by addition, controlled by **gates**. A gate is a sigmoid layer outputting values in (0, 1) that multiply elementwise: 0 = block, 1 = let through.

```text
f_t = sigmoid(W_f @ [h_{t-1}, x_t] + b_f)    forget gate: how much old memory to keep
i_t = sigmoid(W_i @ [h_{t-1}, x_t] + b_i)    input gate: how much new info to write
g_t = tanh(W_g @ [h_{t-1}, x_t] + b_g)       candidate new content
o_t = sigmoid(W_o @ [h_{t-1}, x_t] + b_o)    output gate: how much memory to expose

c_t = f_t * c_{t-1} + i_t * g_t              update memory (elementwise)
h_t = o_t * tanh(c_t)                        hidden state / output
```

Intuition: reading a story, the forget gate drops "the subject is singular" when a new subject appears; the input gate writes the new subject; the output gate decides what is relevant to the next word.

Why gradients survive: along the cell state, `∂c_t/∂c_{t-1} = f_t`. If the forget gate stays near 1, gradients flow back many steps nearly unchanged: an additive "highway", the same idea as ResNet's skip connection. (Initialising the forget-gate bias to 1 is a common trick.)

## GRU: a simpler cousin

The Gated Recurrent Unit (Cho et al., 2014) merges cell and hidden state and uses two gates:

```text
z_t = sigmoid(W_z @ [h_{t-1}, x_t])            update gate
r_t = sigmoid(W_r @ [h_{t-1}, x_t])            reset gate
n_t = tanh(W_n @ [r_t * h_{t-1}, x_t])         candidate
h_t = (1 - z_t) * h_{t-1} + z_t * n_t          interpolate old and new
```

Fewer parameters (3 weight blocks vs LSTM's 4), often similar accuracy. (PyTorch's docs swap the roles of `z` and `1 - z`; same model.)

## In PyTorch

```python
import torch
import torch.nn as nn

B, T, D_in, H = 4, 10, 8, 16                     # batch, time steps, input size, hidden size
x = torch.randn(B, T, D_in)

lstm = nn.LSTM(input_size=D_in, hidden_size=H, num_layers=2, batch_first=True)
out, (h_n, c_n) = lstm(x)                         # initial h_0, c_0 default to zeros
print(out.shape)    # (4, 10, 16): top layer's h_t for EVERY time step
print(h_n.shape)    # (2, 4, 16): final h for EACH layer (num_layers, B, H)
print(c_n.shape)    # (2, 4, 16): final cell state for each layer

# sequence classification: use the last time step's top-layer hidden state
head = nn.Linear(H, 3)
logits = head(out[:, -1, :])                      # (4, 16) -> (4, 3)
# equivalently head(h_n[-1])
```

Watch for: `batch_first=True` makes input `(B, T, D)`; the default is `(T, B, D)`. Many bugs come from this. Parameters per LSTM layer: `4 * (H*D_in + H*H + 2*H)` in PyTorch (it keeps two bias vectors).

For variable-length batches, sequences are padded and either packed with `nn.utils.rnn.pack_padded_sequence` or the last **real** step is selected per example.

## Why transformers replaced RNNs

1. **No parallelism over time.** `h_t` needs `h_{t-1}`, so a 1,000-token sequence takes 1,000 sequential steps. GPUs want big parallel matmuls. A transformer processes all positions at once in training.
2. **Long paths.** Information from token 1 reaches token 1,000 through 999 steps of squeezing into a fixed-size state. In attention, any two positions connect directly (path length 1).
3. **Fixed-size memory bottleneck.** The whole past must fit into `h_t`.

RNNs are not dead: they are cheap at inference (constant memory per step), and modern state-space models (Mamba) and linear-attention RNNs revisit the idea. But the mainstream since 2017 is attention.

## Try it

```python
import torch
rnn = torch.nn.RNN(1, 1, batch_first=True, bias=False)
with torch.no_grad():
    rnn.weight_ih_l0.fill_(1.0); rnn.weight_hh_l0.fill_(0.5)   # w_x = 1, w_h = 0.5
out, h = rnn(torch.tensor([[[1.], [0.], [0.]]]))               # (B=1, T=3, D=1)
print(out.flatten())                                           # [0.7616, 0.3634, 0.1797]
```

Then make the sequence 50 steps long, call `out[0, -1, 0].backward()` and inspect how small the gradient with respect to the first input is (`x.requires_grad_()` first).

## Pitfalls

- Confusing `out` (all steps, top layer) with `h_n` (last step, all layers).
- Forgetting `batch_first=True`, or using it on one module but not another.
- Not detaching the hidden state between truncated-BPTT chunks: the graph grows forever and memory explodes.

### Interview angle

"Why do vanilla RNNs struggle with long sequences and how does LSTM help?" Repeated multiplication by the recurrent Jacobian shrinks gradients; the LSTM's additive cell update with a forget gate gives a gradient path controlled by `f_t`. Then: "Why did transformers replace them?" Parallelism over sequence positions and direct long-range connections.

### Check yourself
- Write the vanilla RNN update. :: `h_t = tanh(W_xh @ x_t + W_hh @ h_{t-1} + b)`.
- Scalar RNN with w_x=1, w_h=0.5, input [1, 0]: compute h_1 and h_2. :: h_1 = tanh(1) ≈ 0.762, h_2 = tanh(0.381) ≈ 0.363.
- What are the LSTM's gates and what does each control? :: Forget (keep old cell memory), input (write new candidate), output (expose memory as h_t).
- Why do gradients survive longer in an LSTM? :: The cell update is additive, so `∂c_t/∂c_{t-1} = f_t`, which can stay near 1 across many steps.
- With `nn.LSTM(..., num_layers=2, batch_first=True)` and input (4, 10, 8), hidden 16: shapes of out and h_n? :: out (4, 10, 16); h_n (2, 4, 16).

### Flashcards
- RNN :: Processes a sequence step by step with shared weights and a hidden state `h_t` summarising the past.
- BPTT :: Backprop through the unrolled RNN; shared-weight gradients are summed over time steps.
- Truncated BPTT :: Backprop only through the last k steps, carrying the (detached) hidden state forward.
- LSTM cell update :: `c_t = f_t * c_{t-1} + i_t * g_t`; `h_t = o_t * tanh(c_t)`.
- GRU :: Two gates (update z, reset r); `h_t = (1-z) h_{t-1} + z n_t`; fewer params than LSTM.
- `nn.LSTM` outputs :: `out` (B, T, H) top layer all steps; `(h_n, c_n)` each (num_layers, B, H).
- Why transformers beat RNNs :: Parallel over positions in training and O(1) path between any two tokens.

# Embeddings: dense vectors for discrete things
<!-- mins: 12 | tags: deep-learning, embeddings, word2vec, nn-embedding -->

## The problem

Neural networks do arithmetic on vectors. Words, product IDs, user IDs and tokens are discrete symbols. How do you feed "cat" into a matrix multiply?

## One-hot encoding and its limits

With a vocabulary of `V` words, represent word `k` as a length-`V` vector with a 1 at position `k`:

```text
vocab: [the, cat, dog, sat]
cat -> [0, 1, 0, 0]
dog -> [0, 0, 1, 0]
```

Problems:

- Huge and sparse: `V = 50,000` means 50,000-dimensional inputs.
- Every pair of words is equally different: the dot product of any two distinct one-hots is 0. "cat" is as far from "dog" as from "carburettor". Nothing learned about cats transfers to dogs.

## Dense embeddings

Instead, give each symbol a learned dense vector of, say, 300 numbers. Similar things end up with similar vectors because the training objective rewards it.

```text
cat -> [ 0.21, -0.40, 0.77, ...]   (300 numbers)
dog -> [ 0.19, -0.35, 0.80, ...]   close to cat
car -> [-0.62,  0.11, 0.05, ...]   far away
```

An **embedding table** is a matrix `E` of shape `(V, d)`. Row `k` is the vector for symbol `k`. Looking up a word is just indexing a row.

## The lookup is a matrix multiply

Multiplying a one-hot row vector by `E` selects one row:

```text
one_hot(cat) @ E = [0, 1, 0, 0] @ E = E[1]
```

So an embedding layer is mathematically a Linear layer (no bias) applied to one-hot inputs, implemented efficiently as indexing. During backprop, only the rows that were looked up receive gradient.

## nn.Embedding

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

emb = nn.Embedding(num_embeddings=5, embedding_dim=3)   # table E: (5, 3), random init
ids = torch.tensor([[0, 2, 4], [1, 1, 3]])              # (B=2, T=3) int64 token ids
vecs = emb(ids)                                         # (2, 3, 3): each id replaced by its row
print(vecs.shape)

same = F.one_hot(ids, num_classes=5).float() @ emb.weight   # (2,3,5) @ (5,3) -> (2,3,3)
print(torch.allclose(vecs, same))                            # True: lookup == one-hot matmul
```

The inputs must be integer (`long`) ids in `[0, V)`. An id out of range gives "index out of range" on CPU and an opaque "device-side assert triggered" on CUDA.

`padding_idx=0` makes row 0 a fixed zero vector that gets no gradient, for padded positions. Embedding tables are often a large share of a language model's parameters: `50,000 x 768 = 38.4M` parameters in a GPT-2-small-sized vocabulary table.

## word2vec intuition (Mikolov et al., 2013)

Idea from linguistics: "you shall know a word by the company it keeps". Words in similar contexts have similar meanings.

**Skip-gram**: given a centre word, predict the words around it within a window. For "the cat sat on the mat" with window 2 and centre "sat", the training pairs are:

```text
(sat, the), (sat, cat), (sat, on), (sat, the)
```

Each word gets a vector. The model scores a pair by the dot product of the centre word's vector and the context word's vector, pushed through a sigmoid.

Computing a softmax over a 50,000-word vocabulary for every pair is expensive, so **negative sampling** turns it into binary classification: real pairs should score high (label 1), and `k` random "noise" words paired with the centre should score low (label 0).

The result: words that appear in similar contexts get pushed towards similar vectors. Famous side effect: vector arithmetic captures relations, `vec(king) - vec(man) + vec(woman)` is closest to `vec(queen)` (approximately, and less cleanly than often claimed).

## Similarity in embedding space

**Cosine similarity** compares directions and ignores length:

```text
cos(a, b) = (a · b) / (|a| * |b|)       in [-1, 1]
```

Example: `a = [1, 2, 0]`, `b = [2, 4, 1]`, `c = [-1, 0, 2]`.

```text
a · b = 2 + 8 + 0 = 10;  |a| = sqrt(5) = 2.236;  |b| = sqrt(21) = 4.583
cos(a, b) = 10 / 10.247 = 0.976        nearly the same direction

a · c = -1 + 0 + 0 = -1;  |c| = sqrt(5) = 2.236
cos(a, c) = -1 / 5 = -0.2              unrelated / slightly opposite
```

```python
a = torch.tensor([1., 2., 0.]); b = torch.tensor([2., 4., 1.]); c = torch.tensor([-1., 0., 2.])
print(F.cosine_similarity(a, b, dim=0))      # tensor(0.9759)
print(F.cosine_similarity(a, c, dim=0))      # tensor(-0.2000)

E = F.normalize(emb.weight, dim=1)           # unit-length rows
sims = E @ E[2]                              # cosine similarity of word 2 to all 5 words
print(sims.topk(3))                          # nearest neighbours (word 2 itself first)
```

Nearest-neighbour search over normalised embeddings is the engine of semantic search, recommendation and retrieval-augmented generation (RAG).

## Embeddings beyond words

- **Categorical features** in tabular models: one embedding per user ID, store ID, product category.
- **Recommenders**: two-tower models learn user and item embeddings; score = dot product.
- **Positions**: transformers add a learned or computed embedding for each position.
- **Contextual embeddings**: word2vec gives "bank" one vector. BERT/GPT produce a different vector for "bank" in "river bank" and "bank account" because each token's representation depends on its context. That is the job of attention, next lesson and the GenAI track.

## Try it

Train tiny embeddings: build skip-gram pairs from a few sentences, make two `nn.Embedding(V, 16)` tables (centre and context), score pairs with a dot product, train with `BCEWithLogitsLoss` against random negatives, then print each word's nearest neighbours by cosine similarity.

## Pitfalls

- Passing float tensors to `nn.Embedding` (must be integer ids).
- Comparing embeddings with raw dot products when their norms vary a lot; normalise or use cosine.
- Assuming static word2vec vectors handle polysemy (they do not).

### Interview angle

"Why embeddings instead of one-hot?" Dense, low-dimensional, learned similarity, generalisation across related items. "Explain word2vec" (skip-gram, negative sampling). "How would you find similar items?" Normalise embeddings and do (approximate) nearest-neighbour search on cosine similarity.

### Check yourself
- Why are one-hot vectors a poor representation for words? :: High-dimensional, sparse, and every pair is equally dissimilar (dot product 0), so nothing transfers between related words.
- What is `nn.Embedding(V, d)` mathematically? :: A (V, d) weight matrix; lookup equals one-hot(id) @ E, i.e. a bias-free Linear layer on one-hot inputs.
- Compute cosine similarity of [1, 2, 0] and [2, 4, 1]. :: 10 / (sqrt(5) * sqrt(21)) ≈ 0.976.
- What does skip-gram predict? :: The context words around a centre word, from the centre word's embedding.
- Why use negative sampling? :: To avoid a full softmax over the vocabulary by turning training into binary classification of real vs random pairs.

### Flashcards
- One-hot encoding :: Length-V vector with a single 1; sparse, all words equidistant.
- Embedding table :: Learned (V, d) matrix; row k is the dense vector for symbol k.
- `nn.Embedding` input :: Integer (int64) ids in [0, V); output appends a dimension d.
- Skip-gram :: word2vec variant: predict surrounding context words from the centre word.
- Negative sampling :: Score real (word, context) pairs high and k random pairs low with a sigmoid.
- Cosine similarity :: `a·b / (|a||b|)`; direction-based similarity in [-1, 1].
- Static vs contextual embeddings :: word2vec gives one vector per word; transformers give a vector per word occurrence depending on context.
- `padding_idx` :: Embedding row fixed at zero with no gradient, for padding tokens.

# Seq2seq and the birth of attention
<!-- mins: 13 | tags: deep-learning, seq2seq, attention, bahdanau -->

## The problem

Translation maps a sequence to a sequence of a **different length** in a different order: "the black cat" -> "le chat noir". A single RNN produces one output per input step, so it cannot do this directly.

## Encoder-decoder (seq2seq)

Sutskever, Vinyals and Le (2014) and Cho et al. (2014) used two RNNs:

- The **encoder** reads the source sentence and ends with a final hidden state: a fixed-size vector meant to summarise the whole sentence.
- The **decoder** starts from that vector and generates the target one token at a time, feeding each generated token back in as the next input, until it emits an end-of-sentence token.

```text
encoder:  the -> black -> cat -> [h_final]
                                     |
decoder:                  <s> -> le -> chat -> noir -> </s>
```

**Teacher forcing**: during training, the decoder is fed the **true** previous token rather than its own prediction, so every step can be trained in parallel from correct context. At inference you must feed back its own outputs, using greedy decoding or **beam search** (keep the `k` best partial translations at each step).

## The bottleneck

Everything the decoder knows about the source must squeeze through one fixed-size vector. Short sentences work. Quality dropped sharply on long sentences: the encoder forgets the beginning by the end. Sutskever et al. even found that reversing the source sentence helped, because it shortened the path between the first source and first target words. That hack is a hint about what was really needed.

## Bahdanau attention (2014)

Bahdanau, Cho and Bengio ("Neural Machine Translation by Jointly Learning to Align and Translate") asked: why force everything into one vector? Keep **all** encoder hidden states `h_1 ... h_S` and let the decoder, at each output step, **look back** at them and pick what it needs.

At decoder step `t`, with previous decoder state `s_{t-1}`:

```text
1. score each source position:  e_tj = v^T tanh(W @ s_{t-1} + U @ h_j)     (additive score)
2. normalise:                    alpha_tj = softmax over j of e_tj          (weights sum to 1)
3. context vector:               c_t = sum over j of alpha_tj * h_j         (weighted average)
4. decoder step uses c_t along with the previous token to produce s_t and the next word
```

The weights `alpha_tj` are a soft, differentiable **alignment**: when producing "chat" the model puts most weight on "cat". Nobody labels the alignment; it is learned end-to-end from translation pairs because it lowers the loss.

```text
            the   black   cat
le          0.9   0.05    0.05
chat        0.05  0.1     0.85
noir        0.05  0.85    0.1      (illustrative attention weights)
```

## Dot-product attention, worked by hand

Luong et al. (2015) simplified the score to a dot product: `e_j = s · h_j`. Example with three encoder states and a decoder query:

```text
h_1 = [1, 0],  h_2 = [0, 1],  h_3 = [1, 1],   query s = [2, 0]

scores:   s·h_1 = 2,  s·h_2 = 0,  s·h_3 = 2
softmax:  e^2 = 7.389, e^0 = 1, e^2 = 7.389; sum = 15.778
alpha  =  [0.468, 0.063, 0.468]
context = 0.468*[1,0] + 0.063*[0,1] + 0.468*[1,1] = [0.937, 0.532]
```

The query "asks for" the first dimension; `h_1` and `h_3` match and dominate the context.

## The vocabulary that carried forward

Rename the pieces and you have the transformer's core operation:

- **Query**: what the current step is looking for (decoder state `s`).
- **Keys**: what each position offers for matching (encoder states `h_j`, used in the score).
- **Values**: what each position contributes if selected (also `h_j` here).
- Output = softmax(query · keys) weighted sum of values.

## In code

```python
import torch
import torch.nn as nn

class AdditiveAttention(nn.Module):                  # Bahdanau-style
    def __init__(self, dec_dim, enc_dim, attn_dim):
        super().__init__()
        self.W = nn.Linear(dec_dim, attn_dim, bias=False)   # projects decoder state
        self.U = nn.Linear(enc_dim, attn_dim, bias=False)   # projects encoder states
        self.v = nn.Linear(attn_dim, 1, bias=False)         # scores each position

    def forward(self, s, H, mask=None):     # s: (B, dec_dim), H: (B, S, enc_dim)
        e = self.v(torch.tanh(self.W(s).unsqueeze(1) + self.U(H)))  # (B,1,A)+(B,S,A) -> (B,S,1)
        e = e.squeeze(-1)                                           # (B, S) scores
        if mask is not None:                                        # mask: (B, S) True = real token
            e = e.masked_fill(~mask, float("-inf"))                 # padding gets zero weight
        alpha = e.softmax(dim=-1)                                   # (B, S), sums to 1 over S
        context = (alpha.unsqueeze(-1) * H).sum(dim=1)              # (B, S, 1)*(B, S, E) -> (B, E)
        return context, alpha

def dot_attention(s, H):                    # Luong-style; s: (B, E), H: (B, S, E)
    scores = (H @ s.unsqueeze(-1)).squeeze(-1)        # (B,S,E) @ (B,E,1) -> (B,S,1) -> (B,S)
    alpha = scores.softmax(dim=-1)                    # (B, S)
    return (alpha.unsqueeze(1) @ H).squeeze(1), alpha # (B,1,S) @ (B,S,E) -> (B,E)
```

## Try it

```python
H = torch.tensor([[[1., 0.], [0., 1.], [1., 1.]]])   # (B=1, S=3, E=2)
s = torch.tensor([[2., 0.]])                         # (B=1, E=2)
context, alpha = dot_attention(s, H)
print(alpha)     # tensor([[0.4683, 0.0634, 0.4683]])
print(context)   # tensor([[0.9366, 0.5317]])
```

Now scale the query to `[20, 0]` and watch the weights become nearly one-hot. Large dot products make softmax "peaky", which is why the transformer divides scores by `sqrt(d)`.

## From here to transformers

In 2017, "Attention Is All You Need" (Vaswani et al.) asked: if attention gives direct access to every position, why keep the RNN at all? The transformer drops recurrence and uses **self-attention**, where every position in a sequence attends to every other position in the same sequence, with learned query, key and value projections, multiple heads, and scaled dot products. All positions are processed in parallel.

That architecture, its components (multi-head attention, positional encodings, causal masks, the residual + LayerNorm block, the feed-forward/SwiGLU sublayer) and the LLMs built on it are covered in detail in the **GenAI track**. You now have every prerequisite: embeddings, softmax, residual connections, LayerNorm, and attention as a weighted average.

## Pitfalls

- Applying softmax over the wrong dimension (over batch or features instead of source positions).
- Forgetting to mask padding positions, so the model attends to padding.
- Thinking attention weights are a reliable explanation of model reasoning. They are a useful signal, not a proof.

### Interview angle

"What problem did attention solve in seq2seq?" The fixed-size bottleneck vector: the decoder could not access the details of long inputs. "Walk through attention computation": score, softmax, weighted sum, then name query, key, value. A follow-up: "Why scale dot products by sqrt(d)?" To keep score variance around 1 so softmax does not saturate.

### Check yourself
- What is the bottleneck in a vanilla seq2seq model? :: The whole source sentence must be compressed into the encoder's single final hidden state.
- What is teacher forcing? :: Feeding the ground-truth previous token to the decoder during training instead of its own prediction.
- List the three steps of attention at one decoder step. :: Score every encoder state against the decoder state, softmax the scores into weights, take the weighted sum of encoder states as the context.
- Query [2, 0], keys/values [1,0], [0,1], [1,1] with dot-product attention: weights? :: About [0.468, 0.063, 0.468].
- What did the transformer remove from attention-based seq2seq? :: The recurrence; it uses only (self-)attention and feed-forward layers, processing positions in parallel.

### Flashcards
- Seq2seq :: Encoder RNN summarises the input; decoder RNN generates the output token by token.
- Teacher forcing :: Training the decoder with ground-truth previous tokens as inputs.
- Beam search :: Decoding that keeps the k most probable partial outputs at each step.
- Bahdanau attention :: Additive scoring `v^T tanh(W s + U h_j)`, softmax, weighted sum of encoder states per decoder step.
- Luong (dot-product) attention :: Score = `s · h_j`; simpler and faster than additive.
- Attention output :: Softmax(query · keys) weighted average of values.
- Attention as alignment :: Learned soft weights showing which source positions each output step uses.
- Attention Is All You Need (2017) :: Transformer: drops recurrence, uses self-attention over all positions in parallel.

# Autoencoders, VAEs and GANs: generative models before diffusion
<!-- mins: 15 | tags: deep-learning, autoencoder, vae, gan, generative -->

## The problem

Everything so far was **discriminative**: given `x`, predict `y`. **Generative** models learn the data distribution itself so they can produce new samples (faces that do not exist), compress data, fill in missing parts, or flag inputs that look unlike the training data. Three families came before today's diffusion models and LLMs: autoencoders, VAEs and GANs.

## Autoencoders

An autoencoder learns to copy its input to its output through a narrow **bottleneck**:

```text
x (784) -> encoder -> z (32) -> decoder -> x_hat (784)
loss = reconstruction error, e.g. mean((x - x_hat)^2)
```

Because `z` is much smaller than `x`, the network cannot memorise pixel by pixel. It must learn a compact code capturing the most important structure. No labels are needed: this is **self-supervised** learning.

Uses:

- **Dimensionality reduction**: a non-linear generalisation of PCA. (A linear autoencoder with MSE loss learns the same subspace as PCA.)
- **Denoising**: corrupt the input, train to reconstruct the clean version.
- **Anomaly detection**: train on normal data; inputs with high reconstruction error are suspicious (fraud, defects).

Why not generate by feeding random `z` into the decoder? Because the plain autoencoder's latent space has no imposed structure. Codes of real images sit in scattered islands; a random `z` usually lands in a gap and decodes to garbage.

## Variational autoencoders (VAE)

Kingma and Welling (2013) made the latent space usable for sampling. Two changes:

1. The encoder outputs a **distribution** for each input, a mean `mu` and a log-variance `logvar` per latent dimension, instead of a single point.
2. The loss adds a **KL divergence** term that pulls each of these distributions towards a standard normal `N(0, I)`.

```text
loss = reconstruction(x, x_hat) + KL( N(mu, sigma^2) || N(0, 1) )
KL per dimension = -0.5 * (1 + logvar - mu^2 - exp(logvar))
```

The two terms pull against each other. Reconstruction wants distinct, precise codes. KL wants every code to look like `N(0, 1)`, so codes overlap and fill the space smoothly. The result: sampling `z ~ N(0, I)` and decoding gives plausible new data, and walking between two codes morphs smoothly.

KL check by hand: `mu = 0, logvar = 0` (exactly standard normal) gives `-0.5 * (1 + 0 - 0 - 1) = 0`. `mu = 1, logvar = 0` gives `-0.5 * (1 + 0 - 1 - 1) = 0.5`: penalised for drifting from the origin.

## The reparameterisation trick

The encoder outputs `mu` and `sigma`, then we **sample** `z`. You cannot backprop through a random sampling step. Rewrite it so the randomness is an input:

```text
eps ~ N(0, 1)            sampled, no parameters
z = mu + sigma * eps     deterministic, differentiable in mu and sigma
```

Now gradients flow into `mu` and `sigma` through ordinary multiply and add. This trick appears throughout ML wherever sampling must be differentiated.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class VAE(nn.Module):
    def __init__(self, d_in=784, d_h=400, d_z=20):
        super().__init__()
        self.enc = nn.Linear(d_in, d_h)
        self.mu = nn.Linear(d_h, d_z)              # mean of q(z|x)
        self.logvar = nn.Linear(d_h, d_z)          # log variance: unconstrained, so stable to learn
        self.dec1 = nn.Linear(d_z, d_h)
        self.dec2 = nn.Linear(d_h, d_in)

    def forward(self, x):                          # x: (N, 1, 28, 28) with pixels in [0, 1]
        h = F.relu(self.enc(x.flatten(1)))         # (N, 400)
        mu, logvar = self.mu(h), self.logvar(h)    # (N, 20) each
        std = torch.exp(0.5 * logvar)              # sigma = exp(logvar / 2)
        z = mu + std * torch.randn_like(std)       # reparameterisation trick
        x_hat = torch.sigmoid(self.dec2(F.relu(self.dec1(z))))  # (N, 784) in [0, 1]
        return x_hat, mu, logvar

def vae_loss(x_hat, x, mu, logvar):
    recon = F.binary_cross_entropy(x_hat, x.flatten(1), reduction="sum")   # per-pixel BCE
    kl = -0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp())          # closed-form KL
    return recon + kl

# generating new digits after training:
# z = torch.randn(16, 20); samples = model.dec2(F.relu(model.dec1(z))).sigmoid().view(16, 1, 28, 28)
```

VAE samples tend to be blurry, partly because pixel-wise reconstruction losses average over plausible outputs. VAEs live on as components: Stable Diffusion runs diffusion in a VAE's latent space.

## GANs: a forger and a detective

Goodfellow et al. (2014) took a different route. Two networks play a game:

- The **generator** `G` turns random noise `z` into a fake sample `G(z)`.
- The **discriminator** `D` sees real and fake samples and outputs the probability that its input is real.

`D` is trained to tell real from fake. `G` is trained to fool `D`. As `D` gets better at spotting fakes, `G` must produce more realistic samples.

```text
z ~ N(0, I) -> [G] -> fake image --\
                                    >--> [D] -> P(real)
             real image -----------/
```

The original objective is a minimax game:

```text
min over G, max over D:  E_real[log D(x)] + E_z[log(1 - D(G(z)))]
```

In practice `G` maximises `log D(G(z))` instead (the "non-saturating" loss), because early on `D` rejects fakes easily and `log(1 - D(G(z)))` has almost no gradient.

## A GAN training step

```python
G = nn.Sequential(nn.Linear(64, 256), nn.ReLU(), nn.Linear(256, 784), nn.Tanh())    # noise -> image in [-1, 1]
D = nn.Sequential(nn.Linear(784, 256), nn.LeakyReLU(0.2), nn.Linear(256, 1))       # image -> real/fake logit
opt_G = torch.optim.Adam(G.parameters(), lr=2e-4, betas=(0.5, 0.999))              # classic GAN settings
opt_D = torch.optim.Adam(D.parameters(), lr=2e-4, betas=(0.5, 0.999))
bce = nn.BCEWithLogitsLoss()

def gan_step(real):                                  # real: (B, 784), scaled to [-1, 1]
    B = real.size(0)
    ones, zeros = torch.ones(B, 1), torch.zeros(B, 1)
    fake = G(torch.randn(B, 64))                     # (B, 784)

    # 1. discriminator: real -> 1, fake -> 0
    d_loss = bce(D(real), ones) + bce(D(fake.detach()), zeros)   # detach: do not update G here
    opt_D.zero_grad(); d_loss.backward(); opt_D.step()

    # 2. generator: make D call the fakes real (non-saturating loss)
    g_loss = bce(D(fake), ones)                      # gradients flow through D into G
    opt_G.zero_grad(); g_loss.backward(); opt_G.step()   # only G's params are stepped
    return d_loss.item(), g_loss.item()
```

Reading notes: `fake.detach()` in the D step stops gradients reaching `G`. In the G step, gradients pass through `D`, but only `opt_G` steps, so `D` is unchanged (its stale grads are zeroed next time).

## Why GANs are hard

- **Instability**: two networks chasing each other can oscillate instead of converging. Loss curves are hard to interpret since each loss depends on the other network.
- **Mode collapse**: `G` finds a few outputs that fool `D` and produces only those (every face looks the same).
- Many fixes: DCGAN architecture rules (2015), Wasserstein GAN with gradient penalty, spectral normalisation, progressive growing. StyleGAN (2018-2020) produced photorealistic faces.

## What came next

| Family | Strength | Weakness |
|---|---|---|
| VAE | stable training, smooth latent space, fast sampling | blurry samples |
| GAN | sharp, realistic samples, fast sampling | unstable, mode collapse, hard to evaluate |
| Diffusion (2020+) | stable training, high quality and diversity | many denoising steps (slower sampling) |

Diffusion models (learn to reverse a gradual noising process) took over image generation around 2021-2022. They and autoregressive LLMs are covered in the GenAI track.

## Try it

Train the VAE on MNIST for 10 epochs (`transforms.ToTensor()` only, so pixels stay in [0, 1] for BCE), then decode a grid of random `z` and display it with `torchvision.utils.make_grid`. Next, encode two digits and decode 10 points on the line between their `mu` vectors.

## Pitfalls

- Using `Normalize` (negative pixel values) with a sigmoid output and BCE loss in a VAE.
- Forgetting `.detach()` on fakes in the discriminator step (wasted computation and unintended generator gradients).
- Judging a GAN by its loss values instead of looking at samples and using metrics like FID.

### Interview angle

"Explain the reparameterisation trick" and "what are the two terms of the VAE loss?" are standard. For GANs: "describe the training loop", "what is mode collapse?", and "why did diffusion models overtake GANs?" (stable training and better coverage of the distribution).

### Check yourself
- Why can't you sample from a plain autoencoder's latent space? :: Its latent codes have no imposed structure; random points fall in regions the decoder never learned.
- What are the two terms in the VAE loss? :: Reconstruction loss plus KL divergence between the encoder's distribution and N(0, I).
- Write the reparameterisation trick. :: `z = mu + sigma * eps` with `eps ~ N(0, I)`, so gradients flow to mu and sigma.
- KL term for one dimension with mu = 1, logvar = 0? :: -0.5 * (1 + 0 - 1 - 1) = 0.5.
- What is mode collapse? :: The generator produces only a few kinds of outputs that fool the discriminator, losing diversity.

### Flashcards
- Autoencoder :: Encoder -> bottleneck code -> decoder trained to reconstruct its input; self-supervised.
- Autoencoder uses :: Compression, denoising, anomaly detection via reconstruction error.
- VAE :: Encoder outputs mu and logvar; loss = reconstruction + KL to N(0, I); sample by decoding z ~ N(0, I).
- Reparameterisation trick :: `z = mu + sigma * eps`, eps ~ N(0, I): makes sampling differentiable.
- VAE KL (per dim) :: `-0.5 * (1 + logvar - mu^2 - exp(logvar))`.
- GAN :: Generator maps noise to samples; discriminator classifies real vs fake; trained adversarially.
- Non-saturating generator loss :: Maximise log D(G(z)) instead of minimising log(1 - D(G(z))) for stronger early gradients.
- Mode collapse :: GAN generator covers only a few modes of the data distribution.

# Reading real deep learning code
<!-- mins: 15 | tags: pytorch, code-reading, resnet, training-script -->

## The problem

You will spend far more time reading model code (from papers, GitHub, colleagues, or an AI assistant) than writing it from scratch. Reading fluently is a learnable procedure: inventory the modules in `__init__`, trace shapes through `forward`, then check the training loop against the canonical five steps.

## Walkthrough 1: a ResNet basic block

This is essentially torchvision's `BasicBlock`, slightly simplified.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class BasicBlock(nn.Module):
    def __init__(self, in_ch, out_ch, stride=1):
        super().__init__()
        # main path: two 3x3 convs. Only the first may downsample (stride 2).
        self.conv1 = nn.Conv2d(in_ch, out_ch, 3, stride=stride, padding=1, bias=False)
        self.bn1 = nn.BatchNorm2d(out_ch)
        self.conv2 = nn.Conv2d(out_ch, out_ch, 3, stride=1, padding=1, bias=False)
        self.bn2 = nn.BatchNorm2d(out_ch)
        # shortcut: identity if shapes match, else a 1x1 conv to match channels and size
        self.shortcut = nn.Identity()
        if stride != 1 or in_ch != out_ch:
            self.shortcut = nn.Sequential(
                nn.Conv2d(in_ch, out_ch, 1, stride=stride, bias=False),
                nn.BatchNorm2d(out_ch),
            )

    def forward(self, x):                      # x: (N, in_ch, H, W)
        out = F.relu(self.bn1(self.conv1(x)))  # (N, out_ch, H/stride, W/stride)
        out = self.bn2(self.conv2(out))        # same shape; no ReLU yet
        out = out + self.shortcut(x)           # residual add: shapes must match exactly
        return F.relu(out)                     # ReLU after the add
```

Questions to ask while reading, with answers:

- **Why `bias=False`?** The following BatchNorm subtracts the mean and adds its own learned `beta`, so a conv bias would be cancelled out. Seeing `bias=False` before a norm layer is normal.
- **Why does the 1x1 shortcut exist?** With `stride=2` or a channel change, `x` and `out` have different shapes and cannot be added.
- **Why no ReLU before the add?** The design (He et al.) keeps the residual branch linear at the end so the block can output values of either sign before the final ReLU.

Shape trace for `BasicBlock(64, 128, stride=2)` on `x` of shape `(8, 64, 32, 32)`:

```text
conv1 (3x3, s=2, p=1)   (8, 128, 16, 16)    (32 + 2 - 3)//2 + 1 = 16
bn1, relu               (8, 128, 16, 16)
conv2 (3x3, s=1, p=1)   (8, 128, 16, 16)
bn2                     (8, 128, 16, 16)
shortcut 1x1 s=2        (8, 128, 16, 16)    (32 - 1)//2 + 1 = 16
add, relu               (8, 128, 16, 16)
```

## Assembling a network from blocks

```python
class SmallResNet(nn.Module):                         # CIFAR-10 sized (32x32 images)
    def __init__(self, n_classes=10):
        super().__init__()
        self.stem = nn.Sequential(nn.Conv2d(3, 64, 3, padding=1, bias=False),
                                  nn.BatchNorm2d(64), nn.ReLU())
        self.layer1 = nn.Sequential(BasicBlock(64, 64), BasicBlock(64, 64))
        self.layer2 = nn.Sequential(BasicBlock(64, 128, stride=2), BasicBlock(128, 128))
        self.layer3 = nn.Sequential(BasicBlock(128, 256, stride=2), BasicBlock(256, 256))
        self.pool = nn.AdaptiveAvgPool2d(1)           # global average pool to 1x1
        self.fc = nn.Linear(256, n_classes)

    def forward(self, x):            # (N, 3, 32, 32)
        x = self.stem(x)             # (N, 64, 32, 32)
        x = self.layer1(x)           # (N, 64, 32, 32)
        x = self.layer2(x)           # (N, 128, 16, 16)
        x = self.layer3(x)           # (N, 256, 8, 8)
        x = self.pool(x).flatten(1)  # (N, 256, 1, 1) -> (N, 256)
        return self.fc(x)            # (N, 10) logits
```

The pattern "each stage halves resolution and doubles channels" is near-universal in CNNs.

## Walkthrough 2: a typical training script

```python
import argparse, torch, torch.nn as nn

def main():
    p = argparse.ArgumentParser()                       # hyperparameters come from the CLI/config
    p.add_argument("--lr", type=float, default=3e-4)
    p.add_argument("--epochs", type=int, default=30)
    p.add_argument("--bs", type=int, default=128)
    args = p.parse_args()

    torch.manual_seed(0)                                # reproducibility
    device = "cuda" if torch.cuda.is_available() else "cpu"
    train_dl, val_dl = build_loaders(args.bs)           # data: check transforms and normalisation
    model = SmallResNet().to(device)                    # model moved BEFORE building optimizer
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.05)
    total = args.epochs * len(train_dl)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=args.lr, total_steps=total)  # warmup + anneal
    loss_fn = nn.CrossEntropyLoss(label_smoothing=0.1)  # regularisation via soft targets
    use_amp = device == "cuda"

    best = 0.0
    for epoch in range(args.epochs):
        model.train()                                   # (1) train mode
        for x, y in train_dl:
            x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
            with torch.autocast(device_type="cuda", dtype=torch.bfloat16, enabled=use_amp):
                loss = loss_fn(model(x), y)             # (2) forward + loss in mixed precision
            opt.zero_grad(set_to_none=True)             # (3) clear grads (None is cheaper than 0)
            loss.backward()                             # (4) backward
            nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            opt.step()                                  # (5) update
            sched.step()                                # per-step schedule
        acc = evaluate(model, val_dl, device)           # must use eval() + no_grad() inside
        if acc > best:
            best = acc
            torch.save({"model": model.state_dict(), "epoch": epoch, "acc": acc}, "best.pt")
        print(f"epoch {epoch} val_acc {acc:.4f} lr {sched.get_last_lr()[0]:.2e}")

if __name__ == "__main__":
    main()
```

Map it to the canonical loop: every line is either the five steps, data/device plumbing, or one of the stabilisers from earlier lessons (schedule, clipping, mixed precision, label smoothing, checkpointing the best model).

## A procedure for any model file

1. **Find the entry point**: `train.py`, `main()`, or the README's run command. Find the config (argparse, YAML, dataclass) and note default sizes.
2. **Inventory `__init__`**: list every submodule with its in/out sizes. This is the architecture.
3. **Trace `forward` with shapes**: write the shape after every line, starting from a concrete input like `(2, 3, 32, 32)` or `(2, 16)` token ids.
4. **Identify the loss** and what the outputs mean (logits? probabilities? per-token?).
5. **Check the loop** against the five steps plus `train()`/`eval()`, `no_grad()`, device moves, schedule placement.
6. **Run it tiny**: smallest config, one batch, print shapes. Reading plus running beats reading alone.

## Tools that help

```python
print(model)                                          # nested module tree with layer sizes
print(sum(p.numel() for p in model.parameters()))     # parameter count

def shape_hook(module, inp, out):                     # print in/out shapes of every leaf layer
    print(f"{module.__class__.__name__:18s} {tuple(inp[0].shape)} -> {tuple(out.shape)}")
for m in model.modules():
    if not list(m.children()):                        # leaf modules only
        m.register_forward_hook(shape_hook)
model(torch.randn(2, 3, 32, 32))
```

Also: `torchinfo.summary(model, input_size=(2, 3, 32, 32))` prints a shape table; `breakpoint()` inside `forward` lets you inspect tensors live. Research code often uses `einops`: `rearrange(x, "b t (h d) -> b h t d", h=8)` reads as "split the last dim into 8 heads of size d and move heads before time". Read the pattern string as a shape annotation.

## Reviewing AI-generated PyTorch code: checklist

- Softmax or sigmoid applied before `CrossEntropyLoss` / `BCEWithLogitsLoss`?
- `model.eval()` and `torch.no_grad()` in evaluation? `model.train()` back afterwards?
- `zero_grad()` once per step; `scheduler.step()` after `optimizer.step()`, at the intended frequency (per step vs per epoch)?
- Model and every batch on the same device? New tensors created inside `forward` use `device=x.device`?
- Reductions over the right `dim` (classes, not batch)? Any accidental broadcasting like `(N,)` vs `(N, 1)`?
- Labels int64 with shape `(N,)` for cross-entropy?
- Layers kept in a plain Python list instead of `nn.ModuleList`?
- Validation transforms free of random augmentation? Test set touched only at the end?
- `loss.item()` used for logging instead of accumulating tensors?

## Reading research repos

Start from the paper's figure of the architecture and find the matching class. Search for `class .*\(nn.Module\)` to list all modules. Expect config-driven construction (`build_model(cfg)`), registries mapping names to classes, and distributed wrappers. Ignore logging and distributed plumbing on the first pass; focus on model, loss and data.

## Try it

Instantiate `SmallResNet`, attach the shape hook, and run a `(2, 3, 32, 32)` tensor through it. Compare the printed shapes to the comments. Then load `torchvision.models.resnet18()` and `print` it: identify the stem, the four stages, the downsampling shortcuts (`downsample`) and the head.

### Interview angle

Interviewers increasingly show a model snippet and ask for the output shape, the parameter count, or the bug. Narrate: inventory, shape trace, loss, loop. Common planted bugs: double softmax, missing `eval()`, wrong `dim`, shape mismatch in a residual add, labels with the wrong dtype.

### Check yourself
- Why are convs before BatchNorm usually `bias=False`? :: BatchNorm subtracts the mean and adds its own beta, which makes the conv bias redundant.
- When does a ResNet block need a 1x1 conv shortcut? :: When stride is not 1 or the channel count changes, so `x` and the main path's output have different shapes.
- Output shape of `BasicBlock(64, 128, stride=2)` on (8, 64, 32, 32)? :: (8, 128, 16, 16).
- What are the steps to read an unfamiliar model file? :: Entry point/config, inventory `__init__`, shape-trace `forward`, identify the loss, check the training loop, run it tiny.
- Name three bugs to look for in AI-generated training code. :: Softmax before CrossEntropyLoss, missing eval()/no_grad() in evaluation, wrong reduction dim or device mismatch (also zero_grad/scheduler order).

### Flashcards
- Reading `__init__` :: Inventory the submodules and their sizes: this is the architecture.
- Reading `forward` :: Trace the shape after every line from a concrete input.
- `bias=False` before BatchNorm :: Conv bias is redundant because BN re-centres and adds beta.
- ResNet stage pattern :: Each stage halves H and W (stride 2) and doubles channels.
- Forward hook :: `module.register_forward_hook(fn)` runs fn(module, inputs, output) after forward; handy for shape printing.
- `AdaptiveAvgPool2d(1)` :: Global average pooling to (N, C, 1, 1) regardless of input size.
- `zero_grad(set_to_none=True)` :: Sets grads to None instead of zero tensors; slightly faster, the default in recent PyTorch.
- einops `rearrange` :: Pattern-string reshaping, e.g. "b t (h d) -> b h t d"; reads as a shape annotation.

# Deep learning interview rapid-fire
<!-- mins: 15 | tags: deep-learning, interview, review -->

## How to use this lesson

Short questions that appear in ML engineer and applied scientist interviews, with the answer you should be able to give in about 30 seconds. Cover the answer, say yours out loud, then compare. Each points back to an earlier lesson.

## Foundations

**Why do neural networks need non-linear activations?** Without them, stacked linear layers collapse to one linear map `W'x + b'`, so depth adds no expressive power.

**Why ReLU over sigmoid in hidden layers?** ReLU does not saturate for positive inputs (gradient 1), is cheap, and gives sparse activations. Sigmoid's gradient is at most 0.25 and vanishes when saturated.

**What is the vanishing gradient problem?** Backprop multiplies per-layer factors; if they are below 1, gradients shrink exponentially with depth and early layers stop learning. Fixes: ReLU, good init, normalisation, residual connections, LSTMs for sequences.

**Explain backpropagation.** Forward pass caches intermediates; backward pass starts at `∂L/∂L = 1` and applies the chain rule in reverse topological order, upstream gradient times local derivative, summing at fan-out. Costs about one extra forward pass.

**Why not initialise weights to zero?** Symmetry: all neurons in a layer get identical gradients and stay identical.

**He vs Xavier init?** He uses `Var(w) = 2/n_in` for ReLU; Xavier `2/(n_in + n_out)` for tanh/sigmoid. Both keep activation variance stable across layers.

## Optimisation

**SGD vs Adam?** SGD uses one global learning rate (often with momentum); Adam adds per-parameter step sizes from running gradient statistics, plus momentum and bias correction. Adam converges faster with less tuning; well-tuned SGD sometimes generalises slightly better in vision.

**Adam vs AdamW?** AdamW decouples weight decay from the adaptive update, so all weights decay uniformly. L2-in-Adam decays weights with large gradient history less.

**Why learning-rate warmup?** Early on, weights are random and Adam's variance estimates are unreliable; large steps can diverge. Warmup ramps the lr up gradually.

**What does gradient clipping do?** Rescales all gradients when their global norm exceeds a threshold, preventing a single bad batch from blowing up the weights.

**Effect of batch size?** Larger batches give less noisy gradients and better hardware use but need more memory and often a larger learning rate; very large batches can generalise worse. Gradient accumulation emulates large batches.

## Regularisation and normalisation

**How does dropout work at train vs test?** Train: zero activations with probability p and scale the rest by `1/(1-p)`. Test: identity.

**BatchNorm vs LayerNorm?** BatchNorm normalises each feature over the batch and uses running stats at inference; LayerNorm normalises each example over its features and behaves the same at train and test. Transformers use LayerNorm (or RMSNorm) because it is independent of batch size and padding.

**How do you reduce overfitting?** More data or augmentation, weight decay, dropout, early stopping, smaller model, pretrained initialisation. First confirm it is overfitting (train/val gap), not leakage.

## Architectures

**Why CNNs for images?** Locality, weight sharing and translation equivariance: far fewer parameters than fully connected layers and built-in image priors.

**Conv output size?** `floor((n + 2p - k)/s) + 1`. Conv parameters: `C_out * (C_in * k * k + 1)`.

**Why residual connections?** `y = x + F(x)` makes identity mappings easy and gives gradients a direct path (`∂y/∂x = 1 + ∂F/∂x`), allowing very deep networks.

**LSTM vs vanilla RNN?** LSTM's gated, additive cell state lets gradients flow over long spans; vanilla RNN gradients vanish through repeated multiplication.

**Why did transformers replace RNNs?** Parallel computation over all positions during training and direct connections between any two positions.

**What is an embedding layer?** A learned `(V, d)` lookup table; equivalent to multiplying a one-hot vector by a weight matrix.

**What problem did attention solve?** The fixed-size bottleneck in seq2seq: the decoder can look at all encoder states and take a softmax-weighted average.

**VAE vs GAN?** VAE: encoder/decoder with reconstruction + KL loss, stable, blurrier samples. GAN: generator vs discriminator game, sharp samples, unstable and prone to mode collapse.

## PyTorch and practice

**What does `model.eval()` do?** Switches Dropout and BatchNorm to inference behaviour. It does not stop gradient tracking; use `torch.no_grad()` for that.

**Why call `optimizer.zero_grad()`?** `.grad` accumulates across `backward()` calls by design; without zeroing, old gradients leak into the update.

**What does `CrossEntropyLoss` expect?** Raw logits `(N, C)` and int64 class indices `(N,)`. It applies log-softmax internally.

**`detach()` vs `no_grad()`?** `detach()` cuts one tensor from the graph; `no_grad()` disables graph building for a whole block.

**Your loss is NaN. What do you check?** Learning rate, log/division of zero, fp16 overflow (use bf16 or GradScaler), NaNs in the data, exploding gradients (clip). Use anomaly detection to locate it.

**Your loss is not decreasing. What do you do?** Check the initial loss (~ln C), overfit one batch, verify data/labels and preprocessing, check gradients flow, sweep the learning rate.

**How do you fit a bigger model on your GPU?** Mixed precision, smaller batch with gradient accumulation, activation checkpointing, then sharding (FSDP/ZeRO) across GPUs.

**DDP vs FSDP?** DDP replicates the model on each GPU and all-reduces gradients; FSDP shards parameters, gradients and optimizer states across GPUs.

**Transfer learning with little data?** Pretrained backbone, new head, freeze then fine-tune with a lower learning rate, match the pretraining preprocessing, augment.

## Quick numbers to know

| Fact | Value |
|---|---|
| Initial CE loss, 10 classes | ln 10 ≈ 2.30 |
| Max derivative of sigmoid | 0.25 |
| Adam defaults | lr 1e-3, beta1 0.9, beta2 0.999, eps 1e-8 |
| fp32 Adam training memory | ~16 bytes per parameter + activations |
| fp16 max value | 65,504 |
| ResNet-50 parameters | ~25.6M |
| Receptive field of n stacked 3x3 convs | (2n + 1) x (2n + 1) |

## Traps interviewers like

- "Is a deeper network always better?" No: without residuals, deeper plain nets train worse (degradation); deeper also costs compute and may overfit.
- "Does `requires_grad=False` freeze BatchNorm?" Not its running statistics; those update in train mode.
- "Can you apply dropout at test time?" Normally no; but Monte Carlo dropout deliberately keeps it on to estimate uncertainty.
- "Does a lower training loss mean a better model?" Only if validation agrees.

### Check yourself
- In one sentence, why do residual connections help train deep networks? :: They make identity easy to learn and give gradients a direct path, avoiding the degradation problem.
- What three things does Adam combine? :: Momentum (first moment), per-parameter RMS scaling (second moment) and bias correction.
- What is the difference between `model.eval()` and `torch.no_grad()`? :: eval switches Dropout/BatchNorm behaviour; no_grad stops gradient tracking. You usually want both for evaluation.
- Give four ways to fit a larger model on limited GPU memory. :: Mixed precision, gradient accumulation with smaller batches, activation checkpointing, FSDP/ZeRO sharding.
- Why do transformers use LayerNorm rather than BatchNorm? :: LayerNorm is per-example, independent of batch size and padding, and identical at train and inference.

### Flashcards
- Non-linearity necessity :: Stacked linear layers equal one linear layer.
- Residual connection gradient :: `∂(x + F(x))/∂x = 1 + ∂F/∂x`: a gradient highway.
- Adam defaults :: lr 1e-3, betas (0.9, 0.999), eps 1e-8.
- `model.eval()` vs `no_grad()` :: eval changes Dropout/BN behaviour; no_grad disables autograd.
- CrossEntropyLoss inputs :: Logits (N, C) and int64 targets (N,); no softmax beforehand.
- Fitting big models :: Mixed precision, grad accumulation, activation checkpointing, FSDP/ZeRO.
- Monte Carlo dropout :: Keeping dropout on at test time and averaging predictions to estimate uncertainty.
- Degradation problem :: Deeper plain networks get higher training error; solved by ResNet's skip connections.
