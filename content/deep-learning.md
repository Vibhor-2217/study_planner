# Deep learning: map of the track and why it works now
<!-- mins: 8 | tags: deep-learning, overview, history -->

> [!TLDR]
> A deep network is a long composition of simple differentiable layers whose millions of parameters are fitted by gradient descent, with gradients from backpropagation. It wins on raw, high-dimensional data (pixels, audio, text) because it **learns its own features**. It became practical around 2012 when big data, GPUs, and a handful of training tricks arrived together.

> [!DEF] Deep learning
> A branch of machine learning whose models are neural networks with many stacked layers, each layer a simple function with adjustable numbers (parameters). All the parameters are tuned together from data, so the network learns its own intermediate features instead of being handed them.
> *Example:* an image classifier that maps raw pixels through 50 layers to the label "cat".

> [!DEF] Representation learning
> Learning, as part of training, how to turn raw input into useful intermediate features, rather than having a human design those features by hand.
> *Example:* the early layers of an image network discover edge detectors on their own.

> [!DEF] Gradient descent
> An iterative method for minimising a function: compute the slope (gradient) of the loss at the current parameters and take a small step in the opposite direction, repeating until the loss stops falling. The loss is a single number that measures how wrong the model's predictions are.
> *Example:* to minimise \( f(w)=w^2 \) from \( w=4 \) with step 0.1, the next \( w \) is \( 4 - 0.1\cdot 8 = 3.2 \).

> [!DEF] Backpropagation (backprop)
> The algorithm that computes the gradient of the loss with respect to every parameter of a layered model in one backward sweep, by applying the chain rule of calculus from the output layer back to the input and reusing shared intermediate results.

## The problem deep learning solves

Classic ML (linear and logistic regression, trees, SVMs) needs good input features. For tabular data a human can design them: age, income, number of past purchases. For an image, a sound clip or a sentence, nobody can write down the features by hand.

A 224x224 colour image is 150,528 numbers. "Is there a cat?" is not a linear function of those pixel values. Before 2012, vision researchers spent years hand-designing feature extractors (SIFT, HOG) and fed them to a linear classifier.

Deep learning replaces hand-designed features with **learned** features. The network is a stack of simple layers. Early layers learn edges, middle layers learn textures and parts, late layers learn whole objects. This is called **representation learning**.

```diagram
{"type":"stack","title":"What each depth learns (a vision CNN)","layers":[
 {"label":"Classifier: 'cat' 0.93","sub":"linear head","tag":"out"},
 {"label":"Whole objects: faces, wheels","sub":"late layers","hl":true},
 {"label":"Parts: eyes, ears, fur patches","sub":"middle layers"},
 {"label":"Textures and simple shapes","sub":"early-middle"},
 {"label":"Edges and colour blobs","sub":"first conv layer"},
 {"label":"Raw pixels 3×224×224","sub":"150,528 numbers","tag":"in"}],
 "side":[{"label":"Learned features","from":1,"to":4}],
 "caption":"Nobody programs these features; they emerge because they reduce the loss (Zeiler and Fergus, 2014, visualised them)."}
```

> [!ANALOGY]
> Classic ML is a chef who is handed pre-chopped ingredients (features) by a human sous-chef. Deep learning hires no sous-chef: it is given the whole raw vegetable and learns its own knife skills, layer by layer.

## The one-paragraph definition

A deep network is a function `y = f(x; θ)` built by composing many simple differentiable functions (layers), with millions or billions of parameters `θ`. We pick `θ` by minimising a loss with gradient descent. The gradients come from **backpropagation**, which is the chain rule applied mechanically.

> [!DEF] Mini-batch
> A small random subset of the training examples (typically 32 to 1024) used to compute one gradient-descent step. It gives a cheap, slightly noisy estimate of the gradient over the whole dataset.

> [!KEY] The whole field in two equations
> The model is a composition of \( L \) layers, and training is gradient descent on the average loss:
> $$ f(x;\theta) = f_L\big(\cdots f_2(f_1(x;\theta_1);\theta_2)\cdots;\theta_L\big), \qquad \theta \leftarrow \theta - \eta\,\nabla_\theta \frac{1}{B}\sum_{i=1}^{B} \ell\big(f(x_i;\theta), y_i\big) $$
> Here \( f_l \) is layer \( l \) with parameters \( \theta_l \), \( \ell \) is the per-example loss, \( B \) is the mini-batch size and \( \eta \) is the learning rate. Backprop is just an efficient way to get \( \nabla_\theta \) for a composition.

That is it. Everything else in this track is about making that recipe work: what layers to use, how to compute gradients efficiently, how to keep training stable, how to write it in PyTorch, and how to read code that does it.

## What changed around 2012

The core ideas (neurons 1958, backprop 1986, CNNs 1989, LSTMs 1997) are old. Three things changed together.

| Ingredient | What happened | Why it mattered |
|---|---|---|
| Data | ImageNet (2009): 1.2M labelled images, 1000 classes; later web-scale text | Big models overfit small data; large data lets large models generalise |
| Compute | GPUs + CUDA (2007); AlexNet (2012) trained on two consumer GPUs | Neural nets are mostly matrix multiplies, which GPUs do massively in parallel |
| Algorithms | ReLU, dropout, good initialisation, BatchNorm, Adam, residual connections, transformers | Made deep stacks trainable without gradients vanishing or exploding |

> [!DEF] Automatic differentiation (autodiff)
> A technique in which software records the elementary operations of a computation as it runs and then applies the chain rule to them to produce exact derivatives. It is neither symbolic algebra nor a finite-difference approximation.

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

```diagram
{"type":"flow","title":"Forward, backward, update","gap":[170,90],"nodes":[
 {"id":"x","label":"batch x","kind":"tensor","col":0,"row":0},
 {"id":"f","label":"layers f₁…f_L","sub":"parameters θ","col":1,"row":0},
 {"id":"l","label":"loss ℓ(ŷ, y)","col":2,"row":0,"hl":true},
 {"id":"g","label":"∇θ ℓ","sub":"backprop","col":1,"row":1},
 {"id":"u","label":"θ ← θ − η∇θ","sub":"optimizer","col":0,"row":1}],
 "edges":[{"from":"x","to":"f","label":"forward"},{"from":"f","to":"l"},
 {"from":"l","to":"g","label":"backward","style":"dashed","hl":true},{"from":"g","to":"u","style":"dashed"},{"from":"u","to":"f","label":"next step","style":"dashed"}],
 "caption":"Solid arrows carry activations forward; dashed arrows carry gradients back and update the weights."}
```

## When deep learning is NOT the answer

> [!DEF] Gradient-boosted trees
> A classic ML model built as a sum of many small decision trees, where each new tree is trained to correct the errors left by the trees before it.
> *Example:* XGBoost and LightGBM are popular libraries for it.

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

Five later lessons go one level deeper: loss landscapes and double descent, why normalisation plus residuals make depth trainable, efficient training recipes, the Transformer as a general architecture, and Vision Transformers versus modern CNNs.

```diagram
{"type":"mindmap","center":"Deep learning","width":520,"branches":[
 {"label":"Foundations","items":["Neuron, MLP","Activations","Shapes"]},
 {"label":"Gradients","items":["Backprop by hand","Autograd engine"],"hl":true},
 {"label":"Making it train","items":["Optimisers, init","Norm + residuals","Regularisation"]},
 {"label":"PyTorch","items":["Tensors, modules","GPUs, debugging","Efficient recipes"]},
 {"label":"Architectures","items":["CNN, RNN, embeddings","Attention, Transformer","ViT, VAE, GAN"]}]}
```

## How to study this track

Do the small numeric examples by hand before reading the code. When you see code, say the shape of every tensor out loud. The "Try it" snippets run in Google Colab (Runtime -> Change runtime type -> GPU for the GPU lessons); PyTorch is preinstalled there.

> [!TRY] Feel why learned features matter
> On your machine, with NumPy only: fit a linear classifier to XOR, then to XOR with one hand-made feature \( x_1 x_2 \) added.
> ```python
> import numpy as np
> X = np.array([[0,0],[0,1],[1,0],[1,1]], float); y = np.array([0,1,1,0], float)
> def fit(F):                                   # least-squares linear fit, F: (4, d)
>     F = np.c_[F, np.ones(len(F))]             # add bias column
>     w = np.linalg.lstsq(F, y, rcond=None)[0]
>     return np.round(F @ w, 2)
> print(fit(X))                                 # [0.5 0.5 0.5 0.5]: a line cannot do XOR
> print(fit(np.c_[X, X[:,0]*X[:,1]]))           # [0 1 1 0] (up to -0.): one good feature solves it
> ```
> A hidden layer is a machine that discovers features like \( x_1 x_2 \) by itself.

### Interview angle

"Why did deep learning take off in 2012 when backprop existed in 1986?" Answer with data, compute and algorithmic tricks, plus autodiff frameworks. A follow-up is "when would you not use deep learning?" Say small tabular data, need for interpretability, or tight latency/compute budgets.

> [!INTERVIEW] Say the "bitter lesson" by name
> Strong candidates connect 2012 to a pattern: Rich Sutton's *The Bitter Lesson* (2019) argues that general methods which scale with compute (search, learning) beat hand-built knowledge in the long run. Hand features (SIFT) lost to CNNs; CNN inductive biases partly lost to Transformers at scale. Then add the caveat: on small tabular data, trees still win (Grinsztajn et al., 2022).

> [!PITFALL] "Deep = many layers, so deeper is always better"
> Before residual connections (2015) and normalisation, plain nets deeper than ~20 layers trained *worse*, even on training data. Depth only helps when the optimisation can use it. "Deep" is about learned hierarchical features, not a layer count.

> [!DEEP] Why depth, and why it works at all
> **Depth is exponentially efficient for some functions.** Telgarsky (2016) built functions that a ReLU net of depth \( k^3 \) computes with a few units per layer but any net of depth \( k \) needs about \( 2^k \) units to approximate. Each ReLU layer can fold the input space like paper, so the number of linear regions can grow exponentially with depth (Montúfar et al., 2014) but only polynomially with width.
>
> **Universal approximation is not the reason.** One hidden layer can already approximate any continuous function on a compact set (Cybenko 1989, Hornik 1991). The question is *efficiency* and *learnability*: deep nets reach good functions with far fewer parameters, and SGD finds them.
>
> **The optimisation puzzle.** The loss is wildly non-convex, yet SGD reliably finds low training loss. Current understanding: in very wide/overparameterised nets most local minima are nearly as good as the global one, saddle points (not bad minima) are the main obstacle, and noise helps escape them. Later lessons cover the lazy/NTK regime and edge-of-stability dynamics.
>
> **Generalisation puzzle.** Zhang et al. (2017) showed ImageNet-sized nets can memorise *random labels* perfectly, so classic capacity bounds say nothing. Yet on real labels they generalise. Explanations combine implicit bias of SGD toward simple/flat solutions, architecture priors (convolution, attention), and data structure. This is still open research.
>
> **Scaling laws.** Kaplan et al. (2020) and Hoffmann et al. (Chinchilla, 2022) found test loss falls as a smooth power law in parameters, data and compute. That predictability is why labs bet billions on bigger models.

> [!REMEMBER]
> - Deep learning = composition of differentiable layers + loss + gradient descent + backprop.
> - It wins by learning features from raw high-dimensional data; trees still win on small tabular data.
> - 2012 = data (ImageNet) + compute (GPUs) + tricks (ReLU, dropout, init) + autodiff frameworks.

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
- The Bitter Lesson (Sutton, 2019) :: General methods that scale with compute (learning, search) eventually beat hand-engineered knowledge.

# The neuron and the perceptron
<!-- mins: 9 | tags: deep-learning, neuron, perceptron, logistic-regression -->

> [!TLDR]
> A neuron computes a weighted sum of its inputs plus a bias, then squashes it with a non-linear activation: \( a = f(w^\top x + b) \). With a sigmoid and cross-entropy loss, one neuron *is* logistic regression. One neuron draws one straight boundary, which is why it cannot solve XOR and why we need layers.

> [!DEF] Artificial neuron
> The basic unit of a neural network: a function that multiplies each input by a weight, adds the results plus a constant (the bias), and passes that single number through a fixed non-linear function.
> *Example:* with inputs \( [1,2] \), weights \( [0.5,-0.25] \) and bias 0.1, the sum is 0.1 and a sigmoid turns it into about 0.525.

> [!DEF] Activation function
> The fixed non-linear function a neuron applies to its weighted sum to produce its output. Without it, any stack of layers would collapse into one linear function.
> *Example:* ReLU, \( \max(0,z) \), and sigmoid are common choices.

> [!DEF] Sigmoid function
> The S-shaped function \( \sigma(z) = 1/(1+e^{-z}) \), which squashes any real number into the range 0 to 1, so its output can be read as a probability.
> *Example:* \( \sigma(0)=0.5 \), \( \sigma(3)\approx 0.95 \).

> [!DEF] Perceptron
> The earliest trainable neuron model (Rosenblatt, 1958): a neuron whose activation is a hard step (output 1 if the weighted sum is positive, else 0), trained by nudging the weights toward each misclassified example rather than by gradient descent.

## The problem

> [!DEF] Logistic regression
> A linear classifier for two classes that computes a weighted sum of the features plus a bias and passes it through a sigmoid to get the probability of class 1. It is trained by minimising cross-entropy.
You already know logistic regression: `p = sigmoid(w · x + b)`. It draws one straight line (a hyperplane) through feature space. Deep learning builds bigger models out of exactly this unit. So the first step is to see logistic regression as a "neuron".

## The artificial neuron

A neuron takes a vector of inputs, computes a weighted sum plus a bias, then applies a non-linear function called the **activation**.

```text
x1 ---w1---\
x2 ---w2----+--> z = w1*x1 + w2*x2 + w3*x3 + b --> a = f(z)
x3 ---w3---/
```

> [!DEF] Cross-entropy loss
> A loss for classification that equals minus the log of the probability the model gave to the correct class, so confident wrong answers are punished heavily and confident right answers cost almost nothing.
> *Example:* predicting 0.9 for the true class costs \( -\ln 0.9 \approx 0.105 \); predicting 0.1 costs about 2.30.

- `z = w · x + b` is the **pre-activation** (also called the logit when it is the final output).
- `a = f(z)` is the **activation** (the neuron's output).
- With `f = sigmoid` and a cross-entropy loss, a single neuron **is** logistic regression.

```diagram
{"type":"flow","title":"One neuron, as a tiny computation graph","gap":[125,70],"nodes":[
 {"id":"x1","label":"x₁ = 1","kind":"tensor","col":0,"row":0},
 {"id":"x2","label":"x₂ = 2","kind":"tensor","col":0,"row":1},
 {"id":"b","label":"b = 0.1","kind":"tensor","col":0,"row":2},
 {"id":"s","label":"Σ","kind":"op","col":1,"row":1},
 {"id":"f","label":"σ","kind":"op","col":2,"row":1,"hl":true},
 {"id":"a","label":"a ≈ 0.525","kind":"tensor","col":3,"row":1}],
 "edges":[{"from":"x1","to":"s","label":"w₁=0.5"},{"from":"x2","to":"s","label":"w₂=−0.25"},{"from":"b","to":"s"},
 {"from":"s","to":"f","label":"z = 0.1"},{"from":"f","to":"a"}],
 "caption":"Σ forms z = w·x + b; the activation σ turns z into the output. Everything in deep learning is built from this pattern."}
```

In symbols, for an input \( x \in \mathbb{R}^{d} \):

$$
z = w^\top x + b = \sum_{j=1}^{d} w_j x_j + b, \qquad a = f(z)
$$

\( w \in \mathbb{R}^d \) are the weights (how much each input matters), \( b \) is the bias (shifts the threshold), \( z \) is the pre-activation and \( f \) is the activation function. The set of points where \( z = 0 \) is a hyperplane: the neuron's decision boundary.

> [!KEY]
> A neuron is "dot product, add bias, apply a fixed non-linear function". The weights define a direction, the bias a threshold, and the activation decides how the output responds to crossing it.

> [!ANALOGY]
> A neuron is a committee vote. Each input is a member; the weight is how loud they are (negative weights vote against). The bias is the chair's prior lean. The activation turns the tally into a decision: a hard yes/no (step) or a confidence (sigmoid).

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

> [!DEF] Linearly separable
> Describes a labelled dataset in which a single straight line (in 2-D), flat plane (in 3-D) or higher-dimensional equivalent (a hyperplane) can put all examples of one class on one side and all of the other class on the other side.
> *Example:* AND on two bits is linearly separable; XOR is not.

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

```diagram
{"type":"plot","title":"XOR: no single line separates the classes","x":[-0.5,1.5],"y":[-0.5,1.5],"xlabel":"x₁","ylabel":"x₂","series":[
 {"label":"class 1","points":[[0,1],[1,0]],"kind":"scatter"},
 {"label":"class 0","points":[[0,0],[1,1]],"kind":"scatter"},
 {"label":"a try: x₁ + x₂ = 0.5","fn":"0.5 - x","style":"dashed"}],
 "caption":"Any line you draw leaves a 0 on the wrong side of some 1. Two lines (two hidden neurons) are needed."}
```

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

> [!TRY] Train a perceptron: AND works, XOR never converges
> Pure NumPy, runs locally. The same rule that learns AND in a few epochs cycles forever on XOR.
> ```python
> import numpy as np
> X = np.array([[0,0],[0,1],[1,0],[1,1]], float)
> def perceptron(y, epochs=20, lr=1.0):
>     w, b = np.zeros(2), 0.0
>     for ep in range(epochs):
>         mistakes = 0
>         for xi, yi in zip(X, y):
>             y_hat = 1.0 if w @ xi + b > 0 else 0.0
>             w += lr * (yi - y_hat) * xi       # moves w only on a mistake
>             b += lr * (yi - y_hat)
>             mistakes += int(y_hat != yi)
>         if mistakes == 0:
>             return f"converged after {ep+1} epochs, w={w}, b={b}"
>     return f"still {mistakes} mistakes after {epochs} epochs"
> print("AND:", perceptron(np.array([0,0,0,1.])))
> print("XOR:", perceptron(np.array([0,1,1,0.])))
> ```
> Then change the activation to a sigmoid and the update to the gradient of cross-entropy: you have just re-derived logistic regression.

## Pitfalls

> [!PITFALL]
> - "A neuron is a perceptron." Historically the perceptron uses a step function and a non-gradient update rule. Modern neurons use smooth or piecewise-linear activations and gradient descent.
> - Forgetting the bias. Without `b`, every decision boundary must pass through the origin.
> - Reading the biology too literally. Real neurons spike in time, have thousands of synapses with complex dynamics and no backprop; the artificial neuron is a math convenience.

> [!MATH] Why sigmoid + cross-entropy gives such a clean gradient
> With \( p = \sigma(z) \), \( z = w^\top x + b \) and binary cross-entropy \( \ell = -[y\log p + (1-y)\log(1-p)] \), use \( \sigma'(z) = p(1-p) \):
> $$ \frac{\partial \ell}{\partial z} = -\frac{y}{p}\,p(1-p) + \frac{1-y}{1-p}\,p(1-p) = p - y $$
> So \( \nabla_w \ell = (p - y)\,x \) and \( \partial \ell / \partial b = p - y \). Compare to the perceptron update \( (y - \hat{y})\,x \): the same shape, but with a soft, confidence-weighted error instead of a 0/1 mistake.

> [!DEEP] Perceptron convergence and what one neuron can and cannot do
> **Novikoff's theorem (1962).** If the data is linearly separable with margin \( \gamma \) (some unit-norm \( w^* \) has \( y_i\, w^{*\top} x_i \ge \gamma \) with labels \( \pm 1 \)) and all \( \|x_i\| \le R \), the perceptron makes at most \( (R/\gamma)^2 \) mistakes, regardless of dataset size or order. Proof sketch: each mistake increases \( w^\top w^* \) by at least \( \gamma \) while \( \|w\|^2 \) grows by at most \( R^2 \); Cauchy-Schwarz caps the number of mistakes.
>
> **Non-separable data.** The perceptron never settles; it cycles. The pocket algorithm or averaged perceptron fix this in practice; logistic regression fixes it by optimising a smooth, convex loss.
>
> **Capacity of one neuron.** Cover's theorem (1965): \( n \) points in general position in \( d \) dimensions have \( 2\sum_{k=0}^{d-1}\binom{n-1}{k} \) linearly separable labelings. Up to \( n \approx 2d \) points, about half of all labelings are separable; beyond that, almost none are. This is the formal sense in which one neuron is weak.
>
> **Why the sigmoid neuron was the breakthrough.** Replacing the step with a differentiable function means a small change to \( w \) causes a small change in the output, so the chain rule can send blame through many stacked neurons. That one design decision is what makes backprop (Rumelhart, Hinton and Williams, 1986) possible.

> [!REMEMBER]
> - Neuron: \( a = f(w^\top x + b) \); a layer stacks neurons as rows of \( W \in \mathbb{R}^{n_{out} \times n_{in}} \).
> - One neuron = one linear boundary, so it cannot do XOR.
> - Smooth activations make neurons differentiable, which is what enables gradient training.

### Interview angle

"How is logistic regression related to a neural network?" It is a one-neuron network with a sigmoid activation and cross-entropy loss. Follow-up: "Why can't a single perceptron learn XOR?" Because XOR is not linearly separable and one neuron produces a linear decision boundary.

> [!INTERVIEW] The follow-up that separates candidates
> "So what is the gradient of logistic loss with respect to the logit?" Answer instantly: \( p - y \). Then note that the same identity holds for softmax + cross-entropy in the multi-class case, which is why every classifier's backward pass starts with "probabilities minus one-hot labels".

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
- Perceptron convergence (Novikoff) :: On separable data with margin γ and radius R, at most (R/γ)² mistakes.
- Gradient of sigmoid + BCE w.r.t. the logit :: p − y.

# Multi-layer perceptrons and why non-linearity matters
<!-- mins: 10 | tags: deep-learning, mlp, universal-approximation -->

> [!TLDR]
> An MLP stacks fully connected layers with a non-linear activation between them: \( h = \text{ReLU}(W_1 x + b_1),\ y = W_2 h + b_2 \). Without the non-linearity, any stack of linear layers collapses into one linear layer. With it, each layer re-maps the data so the next layer's job is easier, and enough hinges can approximate any continuous function.

> [!DEF] Multi-layer perceptron (MLP)
> A neural network made of two or more fully connected layers in sequence, where every neuron in one layer receives every output of the previous layer and a non-linear activation sits between layers. Also called a feed-forward or fully connected network.
> *Example:* 784 pixel inputs → 256 hidden neurons → 10 class scores.

> [!DEF] Hidden layer
> Any layer of a network that sits between the input and the output, so its values are neither given in the data nor directly compared to a target; it computes an intermediate representation the network invents for itself.

> [!DEF] Rectified linear unit (ReLU)
> The activation function \( \text{ReLU}(z) = \max(0, z) \): it passes positive inputs unchanged and outputs zero for negative ones, so its graph is a hinge.
> *Example:* \( \text{ReLU}(-2)=0 \), \( \text{ReLU}(3)=3 \).

> [!DEF] Universal approximation theorem
> A mathematical result (Cybenko 1989, Hornik 1991) stating that a network with a single hidden layer and a suitable non-linear activation can approximate any continuous function on a bounded region as closely as desired, given enough hidden neurons. It promises existence, not that training will find those weights.

## The problem

One neuron gives one linear boundary. Real problems (XOR, images, language) need curved, complicated boundaries. The fix: feed the outputs of one layer of neurons into another layer.

## The multi-layer perceptron (MLP)

An MLP (also "fully connected network" or "feed-forward network") is layers of neurons where every neuron in one layer connects to every neuron in the next.

```diagram
{"type":"nn","title":"MLP 2 → 3 → 1 (the XOR network)","layers":[{"n":2,"label":"input x"},{"n":3,"label":"hidden h = ReLU(W₁x + b₁)","hl":true},{"n":1,"label":"output y = W₂h + b₂"}],
 "caption":"Every arrow is one weight: 2·3 + 3·1 = 9 weights, plus 3 + 1 = 4 biases."}
```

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

> [!MATH] An L-layer MLP in matrix form
> With \( h^{(0)} = x \), for layers \( l = 1, \dots, L \):
> $$ z^{(l)} = W^{(l)} h^{(l-1)} + b^{(l)}, \qquad h^{(l)} = \phi\big(z^{(l)}\big), \qquad \hat{y} = z^{(L)} $$
> \( W^{(l)} \in \mathbb{R}^{n_l \times n_{l-1}} \) maps width \( n_{l-1} \) to width \( n_l \), \( b^{(l)} \in \mathbb{R}^{n_l} \), and \( \phi \) is applied elementwise (no activation on the last layer; the loss handles it). For a batch stored as rows of \( X \in \mathbb{R}^{B \times n_0} \), PyTorch writes the same thing as \( Z = X W^\top + b \).

## Why the non-linearity is essential

Remove the `relu` and stack two linear layers:

```text
y = W2 @ (W1 @ x + b1) + b2
  = (W2 @ W1) @ x + (W2 @ b1 + b2)
  = W' @ x + b'
```

The result is a single linear layer with `W' = W2 @ W1`. No matter how many linear layers you stack, the whole network is still linear and still cannot solve XOR. The activation function between layers is what lets depth add expressive power.

Concrete check: `W1 = [[2]]`, `W2 = [[3]]`, biases 0. Two layers compute `3 * (2 * x) = 6x`, identical to one layer with weight 6.

> [!KEY]
> Linear maps compose into a linear map: \( W_2(W_1 x + b_1) + b_2 = (W_2W_1)x + (W_2 b_1 + b_2) \). Depth only buys expressive power if something non-linear sits between the layers.

```diagram
{"type":"plot","title":"XOR along s = x₁ + x₂: a line cannot, two hinges can","x":[-0.5,2.5],"y":[-0.6,1.4],"xlabel":"s = x₁ + x₂","series":[
 {"label":"targets (s=0,1,2)","points":[[0,0],[1,1],[2,0]],"kind":"scatter"},
 {"label":"ReLU net: relu(s) − 2·relu(s−1)","fn":"relu(x) - 2*relu(x-1)"},
 {"label":"best linear fit","fn":"0.5 + 0*x","style":"dashed"}],
 "caption":"Any linear (or stacked-linear) model gives a straight line; two ReLU hinges bend it into the tent XOR needs."}
```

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

> [!ANALOGY]
> Four coins on a sheet of paper in an XOR pattern cannot be split by one straight cut. Fold the paper along the diagonal (the hidden layer) and the two same-colour coins land on top of each other; now one cut works. ReLU layers are paper folds.

## Universal approximation intuition

The universal approximation theorem (Cybenko 1989, Hornik 1991) says: an MLP with one hidden layer and enough neurons can approximate any continuous function on a bounded region to any accuracy.

Intuition with ReLU: each ReLU neuron is a "hinge", flat then sloped. Adding hinges with different positions and slopes builds a piecewise-linear curve. With enough pieces you can trace any smooth curve as closely as you want.

```text
target curve:      ___/\___/\__
sum of hinges:     ___/\___/\__   (straight segments joined at kinks)
```

```diagram
{"type":"plot","title":"Three ReLU hinges approximate sin(x)","x":[0,6.283],"y":[-1.3,1.3],"xlabel":"x","series":[
 {"label":"sin(x)","fn":"sin(x)"},
 {"label":"0.64·relu(x) − 1.27·relu(x−π/2) + 1.27·relu(x−3π/2)","fn":"0.6366*relu(x) - 1.2732*relu(x-1.5708) + 1.2732*relu(x-4.7124)","style":"dashed"}],
 "marks":[{"x":1.5708,"label":"kink"},{"x":4.7124,"label":"kink"}],
 "caption":"Each hidden ReLU adds one kink; more hidden units means more kinks and a closer fit."}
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

> [!TRY] XOR with a hand-written NumPy MLP (no framework)
> The forward and backward passes are explicit; compare with and without the ReLU.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> X = np.array([[0,0],[0,1],[1,0],[1,1]], float)          # (4, 2)
> y = np.array([[0],[1],[1],[0]], float)                  # (4, 1)
> def train(use_relu, steps=2000, lr=1.0, H=8):
>     W1 = rng.normal(0, 1, (2, H)); b1 = np.zeros(H)     # (2, H)
>     W2 = rng.normal(0, 1, (H, 1)) / np.sqrt(H); b2 = np.zeros(1)
>     for _ in range(steps):
>         z1 = X @ W1 + b1                                # (4, H)
>         h = np.maximum(z1, 0) if use_relu else z1       # the non-linearity (or not)
>         p = 1 / (1 + np.exp(-(h @ W2 + b2)))            # (4, 1)
>         d2 = (p - y) / len(X)                           # dL/dlogit = p - y
>         dW2 = h.T @ d2; db2 = d2.sum(0)
>         dh = d2 @ W2.T                                  # (4, H)
>         dz1 = dh * (z1 > 0) if use_relu else dh         # ReLU gate
>         dW1 = X.T @ dz1; db1 = dz1.sum(0)
>         for P, G in ((W1, dW1), (b1, db1), (W2, dW2), (b2, db2)):
>             P -= lr * G
>     loss = -np.mean(y*np.log(p) + (1-y)*np.log(1-p))
>     return np.round(p.ravel(), 2), round(float(loss), 3)
> print("with ReLU:", train(True))    # ~[0, 1, 1, 0], loss ~0.001
> print("no ReLU:  ", train(False))   # [0.5]*4, loss 0.693 = ln 2
> ```

## Pitfalls

> [!DEF] Logit
> The raw, unbounded score a classifier outputs for a class before a squashing function such as the sigmoid turns it into a probability; for a sigmoid output it equals the log of the odds \( \ln\frac{p}{1-p} \).
> *Example:* a logit of 0 means probability 0.5.

> [!PITFALL]
> - Thinking more linear layers add capacity. Without activations, they collapse to one.
> - Reading the universal approximation theorem as "one hidden layer is enough in practice". It is an existence result, not a training recipe.
> - Putting an activation on the final layer by habit. Regression outputs and classification logits should be raw; the loss applies any squashing.

> [!DEEP] What width and depth really buy
> **Universal approximation, precisely.** Leshno et al. (1993): a one-hidden-layer network with activation \( \phi \) is dense in continuous functions on compact sets *iff* \( \phi \) is not a polynomial. So ReLU, tanh, sigmoid, GELU all qualify; \( \phi(z) = z^2 \) does not. Barron (1993) gives rates: functions with a bounded Fourier moment are approximated to error \( O(1/\sqrt{n}) \) with \( n \) units, independent of input dimension.
>
> **Depth separation.** Eldan and Shamir (2016) exhibit a radial function in \( \mathbb{R}^d \) that a 3-layer net computes with poly(d) units but any 2-layer net needs \( e^{\Omega(d)} \) units. Telgarsky (2016) does the same for deep vs shallow ReLU nets via repeated "tent map" folding: \( k \) composed tents create \( 2^k \) linear pieces with \( O(k) \) units.
>
> **Linear regions.** A ReLU net is a continuous piecewise-linear function. Hanin and Rolnick (2019) showed that at initialisation and during training the *typical* number of regions grows roughly with the total number of neurons, not exponentially with depth. Depth's exponential capacity exists but is not automatically used; it is a potential, not a guarantee.
>
> **Width in the infinite limit.** As width goes to infinity with standard scaling, a randomly initialised MLP becomes a Gaussian process (Neal, 1996; Lee et al., 2018), and training it with small steps becomes kernel regression with the Neural Tangent Kernel (Jacot et al., 2018). Such nets barely move their weights ("lazy" regime) and do **not** learn features. Real nets work better precisely because they leave this regime; the optimisation lessons return to this.

> [!MATH] Counting parameters in general
> For widths \( n_0, n_1, \dots, n_L \), the parameter count is \( \sum_{l=1}^{L} (n_{l-1} n_l + n_l) \). It is dominated by the products of adjacent widths, so doubling every hidden width roughly quadruples the parameters while doubling depth only doubles them.

### Interview angle

"Why do we need activation functions?" is one of the most common DL questions. Show the algebra `W2(W1x + b1) + b2 = W'x + b'`. Follow-up: "Then why go deep instead of wide?" Depth composes and reuses features, giving exponentially more expressive functions per parameter.

> [!INTERVIEW]
> When asked "is a two-layer net enough since it is a universal approximator?", say: universal approximation is about existence, not efficiency or learnability; depth-separation results show some functions need exponentially many units if shallow; and in practice depth with residual connections is what trains well.

> [!REMEMBER]
> - MLP layer: \( h = \phi(Wx + b) \) with \( W \) of shape (n_out, n_in).
> - No non-linearity, no depth: linear layers collapse into one.
> - Universal approximation = existence; depth = efficient, reusable features.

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
- Which activations make a 1-hidden-layer net a universal approximator? :: Any non-polynomial one (Leshno et al., 1993): ReLU, tanh, sigmoid, GELU.
- Depth separation :: Some functions need exponentially many units in a shallow net but only polynomially many in a deeper one (Telgarsky 2016; Eldan and Shamir 2016).

# Activation functions and vanishing gradients
<!-- mins: 11 | tags: deep-learning, activations, relu, gelu, softmax -->

> [!TLDR]
> The activation decides how gradients survive the backward trip: backprop multiplies one factor \( \phi'(z) \) per layer, so saturating functions (sigmoid, tanh) shrink gradients exponentially with depth. ReLU fixed this in 2012 with a derivative of exactly 1 for positive inputs; GELU and SiLU are smooth ReLUs used in Transformers; SwiGLU gates are standard in modern LLMs.

> [!DEF] Vanishing gradient problem
> A training failure in deep networks where the gradient shrinks by a constant factor at each layer on its way back from the loss, so the early layers receive almost no learning signal and barely change.
> *Example:* ten sigmoid layers scale the gradient by at most \( 0.25^{10} \approx 10^{-6} \).

> [!DEF] Exploding gradient problem
> The opposite failure: each layer multiplies the backward signal by a factor above 1, so gradients grow exponentially with depth and updates become huge, often turning the loss into NaN (not a number).

> [!DEF] Saturation (of an activation)
> The regime in which an activation function is almost flat, so changing its input barely changes its output and its derivative is close to zero.
> *Example:* sigmoid saturates for inputs beyond about ±4.

> [!DEF] Softmax
> A function that turns a vector of real-valued scores (logits) into a probability distribution: exponentiate each score, then divide by the sum of the exponentials, so every output is positive and they add up to 1.
> *Example:* softmax([2, 1, 0]) ≈ [0.665, 0.245, 0.090].

## The problem

The previous lesson showed you need a non-linearity. But which one? The choice decides whether gradients survive the trip backwards through many layers. Bad choices made deep nets untrainable for decades.

## Why derivatives matter

During backprop, the gradient reaching layer 1 is a **product** of per-layer factors, each including the activation's derivative `f'(z)`. If each factor is below 1, the product shrinks exponentially with depth. If above 1, it explodes.

Example: sigmoid's derivative is at most 0.25. Through 10 sigmoid layers, even in the best case the gradient is scaled by `0.25^10 ≈ 9.5e-7`. Early layers barely learn. This is the **vanishing gradient problem**.

> [!MATH] Where the product comes from
> For a chain \( h^{(l)} = \phi(W^{(l)} h^{(l-1)}) \), the chain rule gives
> $$ \frac{\partial \mathcal{L}}{\partial h^{(0)}} = \frac{\partial \mathcal{L}}{\partial h^{(L)}} \prod_{l=L}^{1} \operatorname{diag}\!\big(\phi'(z^{(l)})\big)\, W^{(l)} $$
> Each layer contributes a Jacobian: the activation's slopes \( \phi'(z^{(l)}) \) on the diagonal, times the weights. If the typical gain of each factor is \( g \), the gradient scales like \( g^L \): it vanishes for \( g < 1 \) and explodes for \( g > 1 \). Activations control \( \phi' \); initialisation (later lesson) controls the size of \( W \).

```diagram
{"type":"plot","title":"Derivatives: how much gradient each activation lets through","x":[-5,5],"y":[-0.1,1.15],"xlabel":"z","series":[
 {"label":"sigmoid′ = σ(1−σ), max 0.25","fn":"sigmoid(x)*(1-sigmoid(x))"},
 {"label":"tanh′ = 1 − tanh², max 1","fn":"1 - tanh(x)^2"},
 {"label":"ReLU′ = 1 for z > 0","fn":"x > 0 ? 1 : 0"},
 {"label":"GELU′ (smooth step)","fn":"(gelu(x+0.001) - gelu(x-0.001))/0.002","style":"dashed"}],
 "marks":[{"y":0.25,"label":"sigmoid ceiling"}],
 "caption":"Sigmoid never passes more than a quarter of the gradient; ReLU passes all of it whenever the unit is active."}
```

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

```diagram
{"type":"plot","title":"The activations themselves","x":[-4,4],"y":[-1.2,3],"xlabel":"z","series":[
 {"label":"ReLU","fn":"relu(x)"},{"label":"sigmoid","fn":"sigmoid(x)"},{"label":"tanh","fn":"tanh(x)"},
 {"label":"GELU","fn":"gelu(x)","style":"dashed"},{"label":"SiLU","fn":"x*sigmoid(x)","style":"dashed"}],
 "marks":[{"y":0}],
 "caption":"Sigmoid and tanh flatten (saturate) at both ends; ReLU-family curves stay sloped for positive z."}
```

> [!MATH] The formulas and their derivatives
> $$ \sigma(z) = \frac{1}{1+e^{-z}},\quad \sigma'(z) = \sigma(z)\big(1-\sigma(z)\big) \qquad \tanh'(z) = 1 - \tanh^2(z) $$
> $$ \text{ReLU}(z) = \max(0,z),\quad \text{ReLU}'(z) = \mathbb{1}[z>0] \qquad \text{GELU}(z) = z\,\Phi(z),\quad \text{SiLU}(z) = z\,\sigma(z) $$
> \( \Phi \) is the standard normal CDF and \( \mathbb{1}[\cdot] \) is 1 when the condition holds, else 0. Note \( \tanh(z) = 2\sigma(2z) - 1 \): tanh is a rescaled, zero-centred sigmoid, which is why it trains better than sigmoid in hidden layers.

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

> [!DEF] Dead ReLU
> A ReLU neuron whose weighted input is negative for every training example, so it always outputs zero, receives zero gradient, and can never recover through training.

Its weakness is the **dead ReLU**. If a neuron's pre-activation is negative for every input (say after a big bad update), its gradient is 0 forever and it never recovers. Leaky ReLU keeps a small slope (0.01) on the negative side to prevent this.

> [!ANALOGY]
> Backprop through many layers is a message passed down a line of people, each of whom repeats it at some volume. Sigmoid people whisper at a quarter volume at best; after ten people nothing is left. ReLU people either repeat it at full volume or are asleep (zero), and a dead ReLU is someone who never wakes up.

## GELU and SiLU: smooth ReLUs

> [!DEF] Gaussian error linear unit (GELU)
> A smooth ReLU-like activation that multiplies its input by the probability that a standard normal random variable is below it, \( z\,\Phi(z) \); it behaves like ReLU far from zero but curves smoothly and dips slightly negative near zero.
> *Example:* GELU(1) ≈ 0.841, GELU(−1) ≈ −0.159.

GELU and SiLU look like ReLU but are smooth around zero and let small negative values through. Empirically they train slightly better in transformers. You do not need to derive them; recognise them in code: `nn.GELU()`, `F.gelu`, `nn.SiLU()`, `F.silu`.

## SwiGLU: the gated variant in modern LLMs

> [!DEF] SwiGLU
> A gated feed-forward block: the input goes through two separate linear projections, one is passed through SiLU (\( z\cdot\sigma(z) \)) and multiplied elementwise with the other, and a third projection maps the result back to the model width. The SiLU branch acts as a learned, input-dependent gate.

LLaMA, Mistral and most recent LLMs use SwiGLU in their feed-forward block. It uses **two** input projections and multiplies them elementwise:

```text
SwiGLU(x) = (silu(x @ W1) * (x @ W3)) @ W2
```

One branch acts as a learned "gate" on the other. That is why LLaMA code has three weight matrices (`w1`, `w2`, `w3`) in its MLP instead of two.

> [!KEY]
> In SwiGLU, \( \text{FFN}(x) = \big(\text{SiLU}(xW_1) \odot xW_3\big)W_2 \), where \( \odot \) is elementwise product. To keep the parameter count equal to a plain 4× FFN, LLaMA shrinks the hidden width to about \( \tfrac{2}{3}\cdot 4d \) (Shazeer, 2020, "GLU Variants Improve Transformer").

## Softmax: turning scores into probabilities

Softmax takes a vector of logits and returns a probability distribution. Example `z = [2, 1, 0]`:

- `e^2 = 7.389`, `e^1 = 2.718`, `e^0 = 1`, sum = 11.107
- softmax = `[0.665, 0.245, 0.090]`

Softmax is invariant to adding a constant to all logits. Implementations subtract `max(z)` first to avoid overflow in `exp`.

$$
\operatorname{softmax}(z)_i = \frac{e^{z_i}}{\sum_{j} e^{z_j}} = \frac{e^{z_i - m}}{\sum_j e^{z_j - m}}, \qquad m = \max_j z_j
$$

The second form is mathematically identical (the \( e^{-m} \) cancels) but every exponent is now \( \le 0 \), so nothing overflows.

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

> [!TRY] Watch gradients vanish in a 30-layer NumPy network
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> acts = {"sigmoid": (lambda z: 1/(1+np.exp(-z)), lambda z: (s:=1/(1+np.exp(-z)))*(1-s)),
>         "tanh":    (np.tanh, lambda z: 1 - np.tanh(z)**2),
>         "relu":    (lambda z: np.maximum(z, 0), lambda z: (z > 0).astype(float))}
> L, d, B = 30, 256, 64
> for name, (f, df) in acts.items():
>     gain = np.sqrt(2) if name == "relu" else 1.0          # He for ReLU, Xavier-like otherwise
>     Ws = [rng.normal(0, gain/np.sqrt(d), (d, d)) for _ in range(L)]
>     h = rng.normal(size=(B, d)); zs = []
>     for W in Ws:                                          # forward, keep pre-activations
>         z = h @ W; zs.append(z); h = f(z)                 # (B, d)
>     g = np.ones_like(h) / B                               # pretend dLoss/dh_L = 1/B
>     norms = []
>     for W, z in zip(reversed(Ws), reversed(zs)):          # backward: g <- (g * f'(z)) @ W^T
>         g = (g * df(z)) @ W.T; norms.append(np.linalg.norm(g))
>     print(f"{name:8s} grad norm at layer 30: {norms[0]:.2e}   at layer 1: {norms[-1]:.2e}")
> ```
> Expect sigmoid to collapse to around \( 10^{-19} \) at layer 1 while tanh and ReLU (with matched init) stay order 1. Then set `gain = 1.0` for ReLU and watch it shrink too: activation and initialisation work as a pair.

## Pitfalls

> [!PITFALL]
> - Putting ReLU on the final layer of a regression model that must predict negative numbers.
> - Applying softmax and then `CrossEntropyLoss` (double softmax). The model still trains, badly.
> - Using sigmoid in hidden layers of a deep network. Use ReLU/GELU unless you have a reason.
> - Computing `log(softmax(z))` in two steps. Use `log_softmax`, which applies the log-sum-exp trick and never takes \( \log 0 \).

> [!DEEP] What experts know about activations
> **Zero-centring matters.** Sigmoid outputs are always positive, so for a downstream neuron every weight gradient \( \partial \mathcal{L}/\partial w_j = \delta \cdot h_j \) has the same sign as \( \delta \). All weights must move up together or down together, producing zig-zag updates (LeCun et al., "Efficient BackProp", 1998). tanh fixes this; normalisation layers fix it more generally.
>
> **ReLU networks are positively homogeneous.** \( \text{ReLU}(cz) = c\,\text{ReLU}(z) \) for \( c > 0 \), so you can scale one layer's weights up by \( c \) and the next layer's down by \( c \) without changing the function. Loss surfaces therefore have flat "rescaling" directions, which is one reason sharpness-based generalisation measures need care (Dinh et al., 2017).
>
> **Why smooth activations help Transformers.** GELU (Hendrycks and Gimpel, 2016) has a non-zero gradient for slightly negative inputs and a continuous derivative, which gives smoother optimisation at the large learning rates used in LLM training. The gain over ReLU is modest (often a fraction of a perplexity point); gated variants (SwiGLU, GeGLU) give a larger, consistent improvement at equal parameters (Shazeer, 2020).
>
> **Dead units in practice.** With high learning rates, 10–40% of ReLU units in a layer can die. Remedies: lower LR or warmup, Leaky ReLU/ELU/GELU, careful init, and normalisation before the activation (which keeps pre-activations centred around zero, so about half are active).
>
> **Softmax temperature.** \( \operatorname{softmax}(z/T) \): \( T \to 0 \) approaches argmax (one-hot), \( T \to \infty \) approaches uniform. Its Jacobian is \( \operatorname{diag}(p) - pp^\top \), whose entries are bounded by 1/4, so a saturated softmax (one \( p_i \approx 1 \)) also vanishes gradients. This is exactly why attention divides by \( \sqrt{d_k} \).

### Interview angle

"Why ReLU over sigmoid?" Non-saturating for positive inputs (gradient 1), cheap, sparse activations. Follow-ups: "What is a dead ReLU and how do you fix it?" (Leaky ReLU, lower learning rate, good init) and "Why does LLaMA have three matrices in its MLP?" (SwiGLU gating).

> [!INTERVIEW]
> Expect "derive the sigmoid derivative" (\( \sigma' = \sigma(1-\sigma) \)) and "what is the softmax Jacobian" (\( \partial p_i/\partial z_j = p_i(\delta_{ij} - p_j) \)). Being able to say both from memory, and that combined with cross-entropy they collapse to \( p - y \), signals real fluency.

> [!REMEMBER]
> - Backprop multiplies one \( \phi'(z) \) per layer; sigmoid' ≤ 0.25 makes deep sigmoid nets vanish.
> - Hidden layers: ReLU (CNNs), GELU/SiLU (Transformers), SwiGLU in LLM FFNs; no activation on the output logits.
> - Softmax: subtract the max; never softmax before `CrossEntropyLoss`.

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
- Softmax Jacobian :: ∂p_i/∂z_j = p_i(δ_ij − p_j), i.e. diag(p) − p pᵀ.
- Why zero-centred activations help :: Positive-only outputs force all of a neuron's weight gradients to share a sign, causing zig-zag updates.

# Forward pass with shapes: the batch dimension
<!-- mins: 12 | tags: deep-learning, tensors, shapes, pytorch -->

> [!TLDR]
> Most deep learning bugs are shape bugs. Real code always carries a leading **batch** dimension, so a Linear layer computes \( Y = XW^\top + b \) with \( X \) of shape (N, in). Learn four rules (matmul contracts the inner dimension, elementwise ops keep shape, reductions remove a dim, broadcasting stretches size-1 dims) and you can read any model by saying each tensor's shape out loud.

> [!DEF] Tensor
> A multi-dimensional array of numbers that all share one data type, the basic data object of deep learning frameworks. A scalar is a 0-D tensor, a vector 1-D, a matrix 2-D, and a batch of colour images 4-D.

> [!DEF] Forward pass
> Running a network on an input: computing each layer's output from the previous layer's output, from the raw input all the way to the prediction and the loss. The backward pass then goes the other way to compute gradients.

> [!DEF] Batch dimension
> The leading axis of a tensor that indexes independent examples processed together in one forward pass; every layer treats each position along it separately.
> *Example:* in shape (64, 784), the 64 is the batch dimension.

> [!DEF] Broadcasting
> The rule by which array libraries combine tensors of different shapes in an elementwise operation: shapes are aligned from the right, and any dimension of size 1 (or missing) is virtually repeated to match the other tensor, without copying memory.
> *Example:* adding a bias of shape (256,) to activations of shape (64, 256) adds it to all 64 rows.

## The problem

> [!DEF] Tensor shape
> The tuple listing how many entries a tensor has along each of its dimensions (axes), in order.
> *Example:* 64 greyscale 28×28 images have shape (64, 1, 28, 28): batch, channels, height, width.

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

$$
Y = XW^\top + \mathbf{1}b^\top, \qquad X \in \mathbb{R}^{N \times d_{in}},\; W \in \mathbb{R}^{d_{out} \times d_{in}},\; b \in \mathbb{R}^{d_{out}},\; Y \in \mathbb{R}^{N \times d_{out}}
$$

\( \mathbf{1} \) is a column of \( N \) ones; \( \mathbf{1}b^\top \) is the math way of writing "add \( b \) to every row", which is exactly what broadcasting does without materialising the copy.

```diagram
{"type":"matrix","title":"Batched Linear: (N=2, in=3) × (in=3, out=2)","items":[
 {"label":"X (2×3)","values":[[1,2,3],[0,1,0]],"hl":[[1,0],[1,1],[1,2]]},
 {"label":"Wᵀ (3×2)","values":[[1,0],[0,1],[1,1]],"hl":[[0,1],[1,1],[2,1]]},
 {"label":"Y (2×2)","values":[[4,5],[0,1]],"hl":[[1,1]]}],"ops":["×","="],
 "caption":"Each row of Y is one example's output; the shared inner size (3) is contracted away."}
```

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

```diagram
{"type":"flow","title":"Shape tracking through the MNIST MLP","gap":[170,80],"nodes":[
 {"id":"x","label":"(64, 1, 28, 28)","kind":"tensor","sub":"N, C, H, W","col":0,"row":0},
 {"id":"f","label":"(64, 784)","kind":"tensor","col":1,"row":0},
 {"id":"h","label":"(64, 256)","kind":"tensor","col":2,"row":0},
 {"id":"r","label":"(64, 256)","kind":"tensor","col":2,"row":1},
 {"id":"o","label":"(64, 10)","kind":"tensor","sub":"logits","col":1,"row":1,"hl":true},
 {"id":"l","label":"()","kind":"tensor","sub":"scalar loss","col":0,"row":1}],
 "edges":[{"from":"x","to":"f","label":"flatten(1)"},{"from":"f","to":"h","label":"Linear 784→256"},
 {"from":"h","to":"r","label":"ReLU"},{"from":"r","to":"o","label":"Linear 256→10"},{"from":"o","to":"l","label":"CE with y (64,)"}],
 "caption":"Only Linear layers change the last dim; ReLU keeps shape; the loss reduces everything to a scalar."}
```

> [!KEY]
> Gradients mirror shapes: \( \partial \mathcal{L}/\partial T \) always has exactly the shape of \( T \). If your forward trace is right, your mental backward trace is free.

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

> [!DEF] Token
> One unit of text as a language model sees it, such as a word, part of a word, or a punctuation mark, represented by an integer id from a fixed vocabulary.
> *Example:* "unhappy" might be split into the tokens "un" and "happy".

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

> [!DEF] Contiguous tensor
> A tensor whose elements are laid out in memory in exactly the row-major order its current shape implies (last dimension varying fastest), with no gaps or reordering. Operations like transpose produce non-contiguous views of the same memory.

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

> [!TRY] Shape trace and two silent bugs, in NumPy
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> X = rng.normal(size=(64, 1, 28, 28))                  # (N, C, H, W)
> W1, b1 = rng.normal(size=(256, 784)) * 0.05, np.zeros(256)   # nn.Linear layout (out, in)
> W2, b2 = rng.normal(size=(10, 256)) * 0.05, np.zeros(10)
> h = X.reshape(64, -1);            print("flatten ", h.shape)    # (64, 784)
> h = np.maximum(h @ W1.T + b1, 0); print("fc1+relu", h.shape)    # (64, 256)
> logits = h @ W2.T + b2;           print("fc2     ", logits.shape)  # (64, 10)
> # the silent broadcasting bug: targets (N,) vs predictions (N, 1)
> pred, target = rng.normal(size=(64, 1)), rng.normal(size=(64,))
> print("buggy diff shape:", (pred - target).shape)        # (64, 64)!
> print("fixed diff shape:", (pred.squeeze(1) - target).shape)  # (64,)
> # softmax over the wrong axis
> p_bad = np.exp(logits) / np.exp(logits).sum(axis=0, keepdims=True)
> p_ok = np.exp(logits) / np.exp(logits).sum(axis=1, keepdims=True)
> print("rows sum to 1?", np.allclose(p_bad.sum(1), 1), np.allclose(p_ok.sum(1), 1))
> ```
> The buggy MSE would average 4,096 meaningless pairwise differences and still return a number. Add `assert pred.shape == target.shape` to every loss you write.

> [!MATH] Broadcasting, precisely
> Align shapes from the **right**. Two dimensions are compatible if they are equal or one of them is 1; a missing dimension counts as 1. The result takes the larger size in each position. So \( (64, 1) \) and \( (64,) \to (1, 64) \) broadcast to \( (64, 64) \), while \( (B, T, C) + (C,) \) adds a bias at every position. In the backward pass, broadcasting turns into a **sum** over the stretched axes, which is why `db = dY.sum(0)`.

## Pitfalls

> [!PITFALL]
> - Forgetting the batch dimension when testing on one example: use `x.unsqueeze(0)` to make `(1, ...)`.
> - Reducing over the wrong `dim`: `softmax(logits, dim=0)` normalises across the batch instead of across classes.
> - Silent broadcasting: `(N,)` minus `(N, 1)` gives `(N, N)`, not an error. Common in loss code with targets.
> - Using `view` after `transpose` without `.contiguous()`.

> [!ANALOGY]
> Think of a tensor as a warehouse with labelled aisles (dims). A Linear layer relabels only the last aisle; `transpose` swaps aisle labels without moving boxes; `contiguous` physically re-shelves the boxes so they sit in the new order; `view` changes the labels but only works if the boxes are already shelved in that order.

> [!DEEP] Strides, memory and why shapes are a performance topic
> **Strides.** A tensor is a pointer, a shape and a stride per dim (how many elements to skip to move one step along it). A contiguous `(8, 128, 512)` tensor has strides `(65536, 512, 1)`. `transpose(1, 2)` just swaps shape and stride entries (no copy), giving strides `(65536, 1, 512)`, which is no longer row-major. `view` needs a stride pattern compatible with the new shape; `reshape` falls back to a copy. `expand` creates a size-N dim with stride 0: broadcasting without memory.
>
> **Memory layout and speed.** GPU kernels are fastest when the innermost dimension is contiguous and a multiple of 8 or 16 (Tensor Core tile sizes). That is why model widths are 768, 4096, 5120, and why vocabulary sizes are padded (GPT-2's 50,257 is often padded to 50,304, a multiple of 64, for a measurable speed-up). CNNs often run faster in `channels_last` (NHWC) memory format on Tensor Cores even though the logical shape stays NCHW.
>
> **Activation memory.** Training stores every intermediate needed for backward. For a Transformer layer that is on the order of \( 34\,BTd \) bytes in 16-bit precision plus \( 5\,B\,n_{heads}T^2 \) for attention scores (Korthikanti et al., 2022). Shape arithmetic is how you predict out-of-memory errors before they happen.
>
> **einsum as documentation.** `einsum('bhtd,bhsd->bhts', q, k)` states every axis by name; it is the clearest way to write attention scores and is compiled to the same batched matmul. Libraries such as `einops` (`rearrange(x, 'b t (h d) -> b h t d', h=8)`) make reshapes self-checking.

### Interview angle

Interviewers hand you a snippet and ask "what is the shape of `out`?" or "where is the bug?". Talk through each line. A classic trap: `nn.Linear(in, out).weight.shape` is `(out, in)`, not `(in, out)`.

> [!INTERVIEW]
> Narrate shapes with letters, not numbers: "x is B by T by C; the QKV projection makes B, T, 3C; split and view to B, T, H, C over H; transpose to B, H, T, head-dim". Interviewers read this as fluency. Then name one silent bug (broadcasting or wrong-dim softmax) and how you guard against it (asserts, einops).

> [!REMEMBER]
> - `nn.Linear(in, out)`: weight (out, in), computes `X @ W.T + b` on the last dim.
> - Elementwise keeps shape; reductions drop a dim; broadcasting aligns from the right and stretches 1s.
> - A gradient has the same shape as its tensor; assert shapes in loss code.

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
- Broadcasting rule :: Align shapes from the right; each dim must be equal or 1; size-1 dims stretch (stride 0, no copy).
- Stride :: Elements to skip to move one step along a dim; transpose swaps strides without copying data.

# Backpropagation by hand on a tiny network
<!-- mins: 13 | tags: deep-learning, backprop, chain-rule, gradients -->

> [!TLDR]
> Backpropagation computes the gradient of the loss with respect to every weight in one backward sweep, at roughly the cost of one forward pass. It is the chain rule organised on a computation graph: cache values on the way forward, then multiply **upstream gradient × local derivative** at each node in reverse order, summing where paths merge. Do it once by hand with numbers and `loss.backward()` stops being magic.

> [!DEF] Computation graph
> A directed graph that records how a value was computed: each node is one elementary operation (add, multiply, ReLU…), and each edge carries an intermediate result from the operation that produced it to the operation that uses it.
> *Example:* \( L = (w x + b - y)^2 \) is a graph of a multiply, two adds/subtracts and a square.

> [!DEF] Chain rule
> The calculus rule for derivatives of composed functions: if \( y \) depends on \( u \) and \( u \) depends on \( x \), then \( \frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx} \); when \( x \) reaches \( y \) along several paths, the contributions of the paths are added.

> [!DEF] Local derivative
> The derivative of a single node's output with respect to one of its own inputs, computable from that node alone without knowing anything about the rest of the graph.
> *Example:* for \( a \cdot b \), the local derivative with respect to \( a \) is \( b \).

> [!DEF] Upstream gradient
> During the backward pass, the gradient of the final loss with respect to a node's output, delivered to that node from the nodes that consumed it. Multiplying it by the node's local derivative gives the gradient for the node's input.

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

```diagram
{"type":"flow","title":"Backprop stepper: forward values, then gradients","gap":[125,74],"nodes":[{"id":"x","label":"x = 2","kind":"tensor","col":0,"row":0},{"id":"w1","label":"w₁ = 0.5","kind":"tensor","col":1,"row":0},{"id":"m1","label":"×","kind":"op","col":0.5,"row":1},{"id":"b1","label":"b₁ = 0","kind":"tensor","col":1.5,"row":1},{"id":"a1","label":"+","kind":"op","col":1,"row":2},{"id":"r","label":"relu","kind":"op","col":2,"row":2},{"id":"w2","label":"w₂ = 2","kind":"tensor","col":3,"row":1},{"id":"m2","label":"×","kind":"op","col":3,"row":2},{"id":"b2","label":"b₂ = −0.5","kind":"tensor","col":2,"row":3},{"id":"a2","label":"+","kind":"op","col":3,"row":3},{"id":"L","label":"(ŷ − y)²","kind":"op","col":3,"row":4},{"id":"y","label":"y = 1","kind":"tensor","col":2,"row":4}],"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"z₁=1.0"},{"from":"r","to":"m2","label":"h=1.0"},{"from":"w2","to":"m2"},{"from":"m2","to":"a2","label":"2.0"},{"from":"b2","to":"a2"},{"from":"a2","to":"L","label":"ŷ=1.5"},{"from":"y","to":"L"}],"steps":[{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"z₁=1.0"},{"from":"r","to":"m2","label":"h=1.0"},{"from":"w2","to":"m2"},{"from":"m2","to":"a2","label":"2.0"},{"from":"b2","to":"a2"},{"from":"a2","to":"L","label":"ŷ=1.5","hl":true},{"from":"y","to":"L"}],"note":"Forward: compute and CACHE every value. z₁ = 0.5·2 + 0 = 1, h = 1, ŷ = 2·1 − 0.5 = 1.5, L = 0.25."},{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"z₁=1.0"},{"from":"r","to":"m2","label":"h=1.0"},{"from":"w2","to":"m2"},{"from":"m2","to":"a2","label":"2.0"},{"from":"b2","to":"a2"},{"from":"a2","to":"L","label":"∂ŷ = 1.0","hl":true},{"from":"y","to":"L"}],"note":"Backward starts at ∂L/∂L = 1. Local derivative of (ŷ − y)² is 2(ŷ − y) = 1.0."},{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"z₁=1.0"},{"from":"r","to":"m2","label":"h=1.0"},{"from":"w2","to":"m2"},{"from":"m2","to":"a2","label":"∂ = 1.0","hl":true},{"from":"b2","to":"a2","label":"∂b₂ = 1.0","hl":true},{"from":"a2","to":"L","label":"∂ŷ = 1.0"},{"from":"y","to":"L"}],"note":"Add node: copies the upstream gradient 1.0 to both inputs, so ∂L/∂b₂ = 1.0."},{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"z₁=1.0"},{"from":"r","to":"m2","label":"∂h = 2.0","hl":true},{"from":"w2","to":"m2","label":"∂w₂ = 1.0","hl":true},{"from":"m2","to":"a2","label":"∂ = 1.0"},{"from":"b2","to":"a2","label":"∂b₂ = 1.0"},{"from":"a2","to":"L","label":"∂ŷ = 1.0"},{"from":"y","to":"L"}],"note":"Multiply node swaps inputs: ∂w₂ = 1.0 · h = 1.0 and ∂h = 1.0 · w₂ = 2.0."},{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"1.0"},{"from":"b1","to":"a1"},{"from":"a1","to":"r","label":"∂z₁ = 2.0","hl":true},{"from":"r","to":"m2","label":"∂h = 2.0"},{"from":"w2","to":"m2","label":"∂w₂ = 1.0"},{"from":"m2","to":"a2","label":"∂ = 1.0"},{"from":"b2","to":"a2","label":"∂b₂ = 1.0"},{"from":"a2","to":"L","label":"∂ŷ = 1.0"},{"from":"y","to":"L"}],"note":"ReLU is a gate: z₁ = 1 > 0, so it is open and ∂z₁ = 2.0 passes unchanged."},{"edges":[{"from":"x","to":"m1"},{"from":"w1","to":"m1"},{"from":"m1","to":"a1","label":"∂ = 2.0","hl":true},{"from":"b1","to":"a1","label":"∂b₁ = 2.0","hl":true},{"from":"a1","to":"r","label":"∂z₁ = 2.0"},{"from":"r","to":"m2","label":"∂h = 2.0"},{"from":"w2","to":"m2","label":"∂w₂ = 1.0"},{"from":"m2","to":"a2","label":"∂ = 1.0"},{"from":"b2","to":"a2","label":"∂b₂ = 1.0"},{"from":"a2","to":"L","label":"∂ŷ = 1.0"},{"from":"y","to":"L"}],"note":"Add node again: ∂b₁ = 2.0."},{"edges":[{"from":"x","to":"m1","label":"∂x = 1.0"},{"from":"w1","to":"m1","label":"∂w₁ = 4.0","hl":true},{"from":"m1","to":"a1","label":"∂ = 2.0"},{"from":"b1","to":"a1","label":"∂b₁ = 2.0"},{"from":"a1","to":"r","label":"∂z₁ = 2.0"},{"from":"r","to":"m2","label":"∂h = 2.0"},{"from":"w2","to":"m2","label":"∂w₂ = 1.0"},{"from":"m2","to":"a2","label":"∂ = 1.0"},{"from":"b2","to":"a2","label":"∂b₂ = 1.0"},{"from":"a2","to":"L","label":"∂ŷ = 1.0"},{"from":"y","to":"L"}],"note":"Multiply: ∂w₁ = 2.0 · x = 4.0. Every gradient used only an upstream value and a cached forward value."}],"caption":"Press Next: edges first show cached forward values, then are relabelled with gradients (∂) as they flow right-to-left."}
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

> [!KEY]
> Every node only needs to know its own local derivative. The global gradient is assembled by one rule applied everywhere: **downstream gradient = upstream gradient × local derivative**, summed over all paths.

> [!ANALOGY]
> A company misses its profit target (the loss). The CEO sends blame down the org chart: each manager splits the blame they received among their reports in proportion to how much each report's output moved the manager's result. Nobody needs the whole org chart, only their own boss's blame and their own local sensitivity.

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

> [!DEF] Learning rate
> The positive number that sets how big a step gradient descent takes: each parameter moves by the learning rate times its gradient. Too small and training crawls; too large and steps overshoot, so the loss rises or diverges.
> *Example:* with learning rate 0.01 and gradient 4.0, a weight moves by 0.04.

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

> [!DEF] Topological order
> An ordering of the nodes of a directed graph with no cycles in which every node comes after all the nodes that feed into it. Reversing it guarantees that every consumer of a value is processed before the value itself.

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

> [!MATH] Backprop for an MLP in matrix form
> Batch rows in \( X \), layers \( Z^{(l)} = H^{(l-1)}W^{(l)\top} + b^{(l)} \), \( H^{(l)} = \phi(Z^{(l)}) \), loss \( \mathcal{L} \). Write \( \Delta^{(l)} = \partial \mathcal{L}/\partial Z^{(l)} \) (shape \( N \times n_l \)). Then, from the top layer down:
> $$ \frac{\partial \mathcal{L}}{\partial W^{(l)}} = \Delta^{(l)\top} H^{(l-1)}, \qquad \frac{\partial \mathcal{L}}{\partial b^{(l)}} = \mathbf{1}^\top \Delta^{(l)}, \qquad \Delta^{(l-1)} = \big(\Delta^{(l)} W^{(l)}\big) \odot \phi'\big(Z^{(l-1)}\big) $$
> \( \odot \) is elementwise product and \( \mathbf{1}^\top \Delta \) sums over the batch. Two matmuls per layer backward (one for \( \partial\mathcal{L}/\partial W \), one to pass \( \Delta \) down) versus one forward: that is where "backward costs about 2× forward" comes from.

> [!MATH] Softmax + cross-entropy: the gradient is p − y
> Logits \( z \in \mathbb{R}^K \), \( p = \operatorname{softmax}(z) \), one-hot label \( y \), loss \( \ell = -\sum_k y_k \log p_k = -z_c + \log\sum_j e^{z_j} \) for true class \( c \). Differentiate the second form:
> $$ \frac{\partial \ell}{\partial z_i} = -\mathbb{1}[i=c] + \frac{e^{z_i}}{\sum_j e^{z_j}} = p_i - y_i $$
> So the top-layer error signal is simply "predicted probabilities minus one-hot target" (divided by \( N \) for a batch mean). It is bounded in \( [-1, 1] \), never saturates while the answer is wrong, and is why frameworks fuse softmax and cross-entropy into one op.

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

> [!DEF] Gradient check
> A test of hand-written or framework gradients: nudge one parameter up and down by a tiny amount, measure how the loss changes (a finite-difference estimate of the slope), and compare that number with the computed gradient.

> [!TRY] Backprop a softmax MLP in NumPy and gradient-check it
> Write the backward pass from the matrix formulas, then compare against central finite differences \( \frac{\mathcal{L}(\theta+\epsilon) - \mathcal{L}(\theta-\epsilon)}{2\epsilon} \).
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> N, D, H, K = 5, 4, 6, 3
> X = rng.normal(size=(N, D)); y = rng.integers(0, K, N)
> P = {"W1": rng.normal(size=(H, D)) * 0.5, "b1": np.zeros(H),
>      "W2": rng.normal(size=(K, H)) * 0.5, "b2": np.zeros(K)}
> def forward(P):
>     Z1 = X @ P["W1"].T + P["b1"]                       # (N, H)
>     Hh = np.maximum(Z1, 0)                             # (N, H)
>     Z2 = Hh @ P["W2"].T + P["b2"]                      # (N, K) logits
>     Z2 = Z2 - Z2.max(1, keepdims=True)                 # stable softmax
>     Pr = np.exp(Z2) / np.exp(Z2).sum(1, keepdims=True) # (N, K)
>     loss = -np.log(Pr[np.arange(N), y]).mean()
>     return loss, (Z1, Hh, Pr)
> def backward(P, cache):
>     Z1, Hh, Pr = cache
>     dZ2 = Pr.copy(); dZ2[np.arange(N), y] -= 1; dZ2 /= N   # softmax+CE: (p - y)/N
>     g = {"W2": dZ2.T @ Hh, "b2": dZ2.sum(0)}
>     dH = dZ2 @ P["W2"]                                     # (N, H)
>     dZ1 = dH * (Z1 > 0)                                    # ReLU gate
>     g["W1"] = dZ1.T @ X; g["b1"] = dZ1.sum(0)
>     return g
> loss, cache = forward(P); g = backward(P, cache)
> eps = 1e-5
> for name in P:                                             # central differences
>     num = np.zeros_like(P[name])
>     for i in np.ndindex(P[name].shape):
>         old = P[name][i]
>         P[name][i] = old + eps; lp, _ = forward(P)
>         P[name][i] = old - eps; lm, _ = forward(P)
>         P[name][i] = old; num[i] = (lp - lm) / (2 * eps)
>     rel = np.abs(num - g[name]).max() / (np.abs(num).max() + np.abs(g[name]).max())
>     print(f"{name}: max relative error {rel:.1e}")         # expect ~1e-10 or smaller
> ```
> Now introduce a bug (drop the `/= N` or the ReLU mask) and watch the relative error jump to order \( 10^{-1} \).

## Pitfalls

> [!PITFALL]
> - Thinking backprop is a learning algorithm. It only computes gradients; the optimiser (SGD, Adam) does the learning.
> - Forgetting that gradients accumulate on fan-out.
> - Confusing `∂L/∂h` (gradient w.r.t. an activation, used to continue backward) with `∂L/∂w` (gradient w.r.t. a parameter, used for the update).
> - Gradient-checking in float32 or with a kink nearby (ReLU at exactly 0): use float64 and small \( \epsilon \approx 10^{-5} \).

> [!DEEP] Reverse mode, memory, and what frameworks actually do
> **Forward vs reverse mode.** For \( f: \mathbb{R}^n \to \mathbb{R}^m \), forward mode computes Jacobian-vector products \( Jv \) (one input direction per pass); reverse mode computes vector-Jacobian products \( u^\top J \) (one output per pass). A loss has \( m = 1 \) and \( n = 10^9 \), so reverse mode gives the full gradient in one pass, while forward mode would need \( 10^9 \). The cheap-gradient principle (Baur–Strassen; Griewank) says the reverse pass costs a small constant multiple (≤ ~3–5×) of the forward pass.
>
> **Backprop never builds Jacobians.** The Jacobian of a Linear layer w.r.t. its input is \( N d_{out} \times N d_{in} \); nobody materialises it. Each op implements a VJP function: given \( \partial\mathcal{L}/\partial\text{out} \), return \( \partial\mathcal{L}/\partial\text{in} \). That is exactly what a PyTorch `autograd.Function.backward` is.
>
> **Memory is the real cost.** Reverse mode must keep every cached activation until its backward step: memory grows linearly with depth. **Gradient checkpointing** (Chen et al., 2016) stores only every \( \sqrt{L} \)-th activation and recomputes the rest during backward: \( O(\sqrt{L}) \) memory for one extra forward pass. LLM training uses it routinely.
>
> **Historical note.** Reverse-mode differentiation was described by Linnainmaa (1970) and applied to networks by Werbos (1974); Rumelhart, Hinton and Williams (1986) made it famous by showing hidden units learn useful representations.
>
> **Biological plausibility.** Backprop needs symmetric weights in the backward pass (the "weight transport problem"). Feedback alignment (Lillicrap et al., 2016) showed random fixed backward weights still train small nets, an active research area but not used in practice.

### Interview angle

"Explain backpropagation" is near-certain. Say: forward pass caches intermediates; backward pass starts with `∂L/∂L = 1` and applies the chain rule in reverse topological order, multiplying upstream gradient by each node's local derivative; gradients sum at fan-out; cost is about the same as a forward pass. Follow-up: "why reverse mode and not forward mode?" One scalar loss, many parameters: reverse mode gets all gradients in one pass.

> [!INTERVIEW]
> A favourite whiteboard task: "derive the gradient of softmax cross-entropy w.r.t. the logits". Write \( \ell = -z_c + \log\sum_j e^{z_j} \), differentiate, get \( p - y \). Then "and for a Linear layer?" \( dW = \Delta^\top X \), \( dX = \Delta W \), \( db = \sum \Delta \). Close with "and I would gradient-check it with central differences in float64".

> [!REMEMBER]
> - Backward = upstream gradient × local derivative, reverse topological order, sum at fan-out.
> - Linear backward: `dX = dY @ W`, `dW = dY.T @ X`, `db = dY.sum(0)`; softmax + CE gives `p − y`.
> - Backprop costs ~2× forward in compute but stores all activations; that memory is what checkpointing trades away.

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
- Softmax + cross-entropy gradient w.r.t. logits :: p − y (probabilities minus one-hot), divided by N for a batch mean.
- Gradient checkpointing :: Store only some activations and recompute the rest during backward; O(√L) memory for ~one extra forward.
- Forward vs reverse mode AD :: Forward = JVP, one input direction per pass; reverse = VJP, one output per pass, ideal for scalar losses.

# Build an autograd engine from scratch
<!-- mins: 15 | tags: deep-learning, autograd, micrograd, backprop -->

> [!TLDR]
> An autograd engine wraps every number in an object that remembers its inputs and a tiny closure for its local chain-rule step. Ordinary arithmetic then builds a directed acyclic graph (DAG); `backward()` topologically sorts it and runs the closures in reverse, accumulating gradients with `+=`. PyTorch autograd is this exact idea on tensors, in C++/CUDA.

> [!DEF] Autograd engine
> The part of a deep learning framework that implements automatic differentiation: it records each operation as the forward computation runs, then walks that record backwards applying each operation's local derivative to produce the gradient of the output with respect to every input.
> *Example:* PyTorch's `loss.backward()`; Karpathy's micrograd is a 100-line version for scalars.

> [!DEF] Directed acyclic graph (DAG)
> A graph whose edges have a direction and that contains no cycles, so following arrows can never bring you back to where you started. A computation graph is always a DAG because a value cannot depend on itself.

> [!DEF] Closure
> A function bundled together with the variables from the surrounding scope that it refers to, so it can use them later even after that scope has finished running.
> *Example:* each micrograd operation stores a small `_backward` closure that remembers its own inputs and output.

## The problem

`loss.backward()` feels like magic. It is not. This lesson builds the whole mechanism in about 60 lines of Python, closely following Andrej Karpathy's **micrograd** (github.com/karpathy/micrograd; his video "The spelled-out intro to neural networks and backpropagation" walks through it). After this, PyTorch's autograd is just the same idea on tensors, in C++ and CUDA.

## The design

Wrap every number in a `Value` object that remembers:

- `data`: the number itself
- `grad`: `∂L/∂(this value)`, filled in by the backward pass
- `_prev`: the Values it was computed from (its children in the graph)
- `_backward`: a closure that pushes this node's `grad` into its children using the local derivative

Overloading `+`, `*` and friends builds the graph automatically as you write ordinary arithmetic. This is exactly how PyTorch records operations on tensors with `requires_grad=True`.

```diagram
{"type":"graph","title":"The DAG for L = (a·b + c)·f","nodes":[
 {"id":"a","label":"a=2","x":0,"y":0},{"id":"b","label":"b=−3","x":0,"y":1.2},{"id":"c","label":"c=10","x":1.4,"y":2.2},
 {"id":"e","label":"e=a·b","x":1.4,"y":0.6},{"id":"d","label":"d=e+c","x":2.8,"y":1.2},{"id":"f","label":"f=−2","x":2.8,"y":2.4},
 {"id":"L","label":"L=d·f","x":4.2,"y":1.8}],
 "edges":[{"from":"a","to":"e","directed":true},{"from":"b","to":"e","directed":true},{"from":"e","to":"d","directed":true},
 {"from":"c","to":"d","directed":true},{"from":"d","to":"L","directed":true},{"from":"f","to":"L","directed":true}],
 "notes":{"e":"−6","d":"4","L":"−8"},
 "steps":[
  {"hl":["a","b","c","f"],"notes":{"e":"−6","d":"4","L":"−8"},"note":"Forward: leaves first, then e = −6, d = 4, L = −8. Topological order: a, b, e, c, d, f, L."},
  {"hl":["L"],"done":[],"notes":{"L":"g=1"},"note":"Seed: L.grad = 1. Process nodes in REVERSE topological order."},
  {"hl":["d","f"],"hlEdges":[["d","L"],["f","L"]],"notes":{"L":"g=1","d":"g=−2","f":"g=4"},"note":"L = d·f (multiply swaps): d.grad = f = −2, f.grad = d = 4."},
  {"hl":["e","c"],"hlEdges":[["e","d"],["c","d"]],"notes":{"L":"g=1","d":"g=−2","f":"g=4","e":"g=−2","c":"g=−2"},"note":"d = e + c (add copies): e.grad = c.grad = −2."},
  {"hl":["a","b"],"done":["L","d","f","e","c"],"hlEdges":[["a","e"],["b","e"]],"notes":{"L":"g=1","d":"g=−2","f":"g=4","e":"g=−2","c":"g=−2","a":"g=6","b":"g=−4"},"note":"e = a·b: a.grad = b·(−2) = 6, b.grad = a·(−2) = −4. Done in one reverse sweep."}],
 "caption":"Each node only knows its own op; the reverse sweep stitches the chain rule together."}
```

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

> [!ANALOGY]
> Each `Value` is a receipt that records which receipts it was computed from and how to split a refund. `backward()` walks the receipts newest-first and splits the refund (the gradient) back to the original purchases.

> [!DEF] Vector-Jacobian product (VJP)
> The quantity each operation's backward step computes: the incoming gradient vector multiplied by the operation's Jacobian (the table of partial derivatives of every output with respect to every input), evaluated directly without ever building that table.

> [!MATH] Autograd as vector-Jacobian products
> Each op \( y = g(x) \) registers a VJP: given \( \bar{y} = \partial\mathcal{L}/\partial y \), it returns \( \bar{x} = \bar{y}^\top \frac{\partial y}{\partial x} \). For \( y = a \cdot b \): \( \bar{a} = \bar{y}\,b,\ \bar{b} = \bar{y}\,a \). For \( Y = XW \): \( \bar{X} = \bar{Y}W^\top,\ \bar{W} = X^\top \bar{Y} \). If a value feeds several ops, the multivariable chain rule says \( \bar{x} = \sum_{k} \bar{x}^{(k)} \): that sum is the `+=`.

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

> [!TRY] Level up: a tensor autograd in NumPy (40 lines)
> Same design as micrograd, but nodes hold arrays, so the closures are the matrix VJPs. Note the "un-broadcast" sum for the bias.
> ```python
> import numpy as np
> class T:
>     def __init__(self, data, prev=(), back=lambda: None):
>         self.data = np.asarray(data, float); self.grad = np.zeros_like(self.data)
>         self._prev, self._back = prev, back
>     def __matmul__(self, o):
>         out = T(self.data @ o.data, (self, o))
>         def back():                                # VJP of matmul
>             self.grad += out.grad @ o.data.T       # (N, out) @ (out, in) -> (N, in)
>             o.grad += self.data.T @ out.grad       # (in, N) @ (N, out) -> (in, out)
>         out._back = back; return out
>     def __add__(self, o):                          # o may be a broadcast bias (out,)
>         out = T(self.data + o.data, (self, o))
>         def back():
>             self.grad += out.grad
>             o.grad += out.grad.sum(0) if o.data.ndim < out.data.ndim else out.grad
>         out._back = back; return out
>     def relu(self):
>         out = T(np.maximum(self.data, 0), (self,))
>         def back(): self.grad += (self.data > 0) * out.grad
>         out._back = back; return out
>     def mse(self, y):
>         out = T(((self.data - y) ** 2).mean(), (self,))
>         def back(): self.grad += 2 * (self.data - y) / self.data.size * out.grad
>         out._back = back; return out
>     def backward(self):
>         topo, seen = [], set()
>         def build(v):
>             if id(v) not in seen:
>                 seen.add(id(v)); [build(c) for c in v._prev]; topo.append(v)
>         build(self); self.grad = np.ones_like(self.data)
>         for v in reversed(topo): v._back()
>
> rng = np.random.default_rng(0)
> X, y = rng.normal(size=(8, 3)), rng.normal(size=(8, 1))
> W1, b1, W2, b2 = (T(rng.normal(size=s) * 0.5) for s in [(3, 4), (4,), (4, 1), (1,)])
> out = (T(X) @ W1 + b1).relu() @ W2 + b2        # (8, 1)
> loss = out.mse(y); loss.backward()
> def f():                                        # same loss, plain NumPy
>     return ((np.maximum(X @ W1.data + b1.data, 0) @ W2.data + b2.data - y) ** 2).mean()
> eps, i = 1e-6, (1, 2)
> W1.data[i] += eps; lp = f(); W1.data[i] -= 2 * eps; lm = f(); W1.data[i] += eps
> print(f"autograd {W1.grad[i]:.6f}  numeric {(lp - lm) / (2 * eps):.6f}")  # should match
> ```

## Pitfalls

> [!PITFALL]
> - Using `=` instead of `+=` in `_backward`: breaks any value used more than once.
> - Forgetting to reset gradients between steps.
> - Calling `backward()` twice on the same graph in PyTorch: by default the graph's saved values are freed after the first call (`retain_graph=True` keeps them).
> - Modifying a tensor in place after autograd saved it (`x += 1`, `relu_(...)`): PyTorch raises "one of the variables needed for gradient computation has been modified by an inplace operation".

> [!DEEP] How real autograd differs from micrograd
> **Define-by-run tape.** PyTorch builds the graph dynamically during the forward pass: every op on a tensor with `requires_grad=True` creates a `grad_fn` node (e.g. `MulBackward0`) holding saved tensors and links (`next_functions`) to its inputs' nodes. Leaves you created accumulate into `.grad` through an `AccumulateGrad` node. The graph is freed after `backward()`, which is why Python control flow (loops, ifs) just works.
>
> **Saved tensors and version counters.** Each tensor has a version counter bumped by in-place ops. When backward unpacks a saved tensor whose version changed, it raises an error rather than silently computing a wrong gradient.
>
> **Turning it off.** `torch.no_grad()` / `torch.inference_mode()` skip graph building (less memory, faster eval). `x.detach()` returns a tensor sharing storage but cut from the graph: the standard way to stop gradients (target networks, straight-through tricks, logging).
>
> **Higher-order gradients.** `torch.autograd.grad(loss, params, create_graph=True)` makes the backward pass itself differentiable, enabling Hessian-vector products, gradient penalties (WGAN-GP) and MAML.
>
> **Functional autodiff.** JAX treats differentiation as a program transformation: `jax.grad`, `jax.vjp`, `jax.jvp`, composable with `jit` and `vmap`. PyTorch 2's `torch.func` offers the same, and `torch.compile` uses AOTAutograd to trace forward and backward into one graph that a compiler (Inductor) fuses into fast kernels.
>
> **Custom ops.** Subclass `torch.autograd.Function` with static `forward(ctx, ...)` (save what you need with `ctx.save_for_backward`) and `backward(ctx, grad_out)` returning one gradient per input. FlashAttention and fused kernels plug in exactly this way.

### Interview angle

"Implement autograd for scalars" is a realistic ML-engineer coding question. Key points to state: each op records its inputs and a local-gradient closure; backward does a topological sort and runs closures in reverse; gradients accumulate with `+=`.

> [!INTERVIEW]
> Likely follow-ups: "Why does PyTorch accumulate gradients instead of overwriting?" (fan-out correctness, and it enables gradient accumulation across micro-batches). "What does `detach()` do?" (same data, no graph). "What is the difference between `no_grad` and `eval()`?" (`no_grad` stops graph building; `eval()` switches dropout/BatchNorm behaviour; you usually want both at inference).

> [!REMEMBER]
> - A node = value + inputs + local backward closure; arithmetic builds the DAG.
> - `backward()`: topological sort, seed grad 1, run closures in reverse, `+=` at fan-out.
> - Zero grads every step; never mutate in place what autograd saved.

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
- `x.detach()` :: Returns a tensor sharing x's data but cut off from the autograd graph (no gradient flows through it).
- VJP :: Vector-Jacobian product ȳᵀ ∂y/∂x: what each op's backward computes, without ever building the Jacobian.

# Optimisers: SGD, momentum, Adam and learning-rate schedules
<!-- mins: 14 | tags: deep-learning, optimisers, adam, learning-rate -->

> [!TLDR]
> The optimiser turns gradients into weight updates. Mini-batch SGD makes cheap noisy steps; momentum averages steps to cancel zig-zags; Adam additionally divides each parameter's step by the RMS of its recent gradients, with a bias correction for the zero start. AdamW + linear warmup + cosine decay + gradient clipping is the default recipe for Transformers; SGD + momentum remains strong for CNNs.

> [!DEF] Stochastic gradient descent (SGD)
> Gradient descent in which each step uses the gradient computed on a small random mini-batch instead of the whole dataset, trading a little noise in each step for many more, much cheaper steps.

> [!DEF] Momentum
> An optimiser modification that keeps a running, decaying sum of past gradients (a velocity) and steps along it instead of along the latest gradient alone, so directions that stay consistent speed up and directions that flip sign cancel out.
> *Example:* with decay 0.9 and a constant gradient of 1, the velocity grows toward 10.

> [!DEF] Adam
> An adaptive optimiser (Kingma and Ba, 2014) that keeps two running averages per parameter, of the gradient (momentum) and of the squared gradient, and divides the first by the square root of the second, so every parameter gets its own step size of roughly the learning rate. A bias correction fixes both averages starting at zero.

> [!DEF] Learning-rate schedule
> A rule that changes the learning rate over the course of training rather than keeping it fixed, typically ramping it up briefly at the start (warmup) and lowering it toward the end so training settles.
> *Example:* linear warmup over 1,000 steps followed by cosine decay to 10% of the peak.

## The problem

Backprop gives you the gradient. The optimiser decides how to turn that gradient into a weight update. Plain gradient descent on the full dataset is too slow for millions of examples, oscillates in narrow valleys, and treats every parameter the same. Modern optimisers fix each of these.

## SGD and mini-batches

Full-batch gradient descent computes the gradient over the whole dataset for every step. With a million images that is one step per full pass.

**Stochastic gradient descent (SGD)** estimates the gradient from a random **mini-batch** (typically 32 to 4096 examples):

```text
g = gradient of mean loss over the mini-batch
w = w - lr * g
```

> [!DEF] Epoch
> One complete pass of training over every example in the training set; a run usually lasts many epochs, each made of many mini-batch steps.
> *Example:* 50,000 images with batch size 100 gives 500 steps per epoch.

The estimate is noisy but unbiased, and you get thousands of updates per pass. The noise even helps escape sharp minima. One pass through the data is an **epoch**; one update is a **step** or **iteration**.

"SGD" in papers and in `torch.optim.SGD` almost always means mini-batch SGD.

$$
g_t = \frac{1}{B}\sum_{i \in \mathcal{B}_t} \nabla_\theta \ell(x_i, y_i; \theta_t), \qquad \theta_{t+1} = \theta_t - \eta\, g_t
$$

\( \mathcal{B}_t \) is the random mini-batch of size \( B \) at step \( t \) and \( \eta \) the learning rate. Because the batch is random, \( \mathbb{E}[g_t] \) equals the full-data gradient (unbiased), with variance shrinking like \( 1/B \).

> [!ANALOGY]
> Full-batch descent is polling every citizen before each policy change. SGD polls 64 random citizens: each decision is a bit noisy, but you make thousands of decisions in the time the census takes, and the average direction is right.

## Momentum

Picture a long narrow valley. The gradient points mostly across the valley (steep walls), so SGD zig-zags and crawls along the floor.

Momentum keeps a running velocity:

```text
v = beta * v + g          (beta typically 0.9)
w = w - lr * v
```

Components that flip sign each step (the zig-zag) cancel out in `v`. Components that point the same way every step add up. With a constant gradient `g = 1` and `beta = 0.9`: `v = 1, 1.9, 2.71, 3.44, ...` approaching `1 / (1 - 0.9) = 10`. Momentum can speed consistent directions up to 10x.

```diagram
{"type":"plot","title":"Optimizers on an elongated bowl f = ½(w₁² + 20·w₂²)","x":[-4.5,1],"y":[-1.2,1.2],"xlabel":"w₁ (shallow direction)","ylabel":"w₂ (steep)","series":[{"label":"SGD (lr 0.09)","points":[[-4.0,1.0],[-3.64,-0.8],[-3.31,0.64],[-3.01,-0.51],[-2.74,0.41],[-2.5,-0.33],[-2.27,0.26],[-2.07,-0.21],[-1.88,0.17],[-1.71,-0.13],[-1.56,0.11],[-1.42,-0.09],[-1.29,0.07],[-1.17,-0.05],[-1.07,0.04],[-0.97,-0.04],[-0.88,0.03],[-0.8,-0.02],[-0.73,0.02],[-0.67,-0.01],[-0.61,0.01],[-0.55,-0.01],[-0.5,0.01],[-0.46,-0.01],[-0.42,0.0],[-0.38,-0.0]],"kind":"line"},{"label":"Momentum (lr 0.03, β 0.8)","points":[[-4.0,1.0],[-3.88,0.4],[-3.67,-0.32],[-3.39,-0.7],[-3.06,-0.59],[-2.71,-0.14],[-2.35,0.3],[-1.99,0.47],[-1.64,0.33],[-1.31,0.02],[-1.01,-0.24],[-0.74,-0.31],[-0.5,-0.17],[-0.29,0.04],[-0.12,0.18],[0.03,0.19],[0.14,0.08],[0.23,-0.06],[0.29,-0.13],[0.33,-0.11],[0.35,-0.03],[0.36,0.05],[0.36,0.09],[0.34,0.06],[0.32,0.01],[0.29,-0.04]],"kind":"line"},{"label":"Adam (lr 0.2)","points":[[-4.0,1.0],[-3.8,0.8],[-3.6,0.6],[-3.4,0.41],[-3.2,0.23],[-3.01,0.06],[-2.81,-0.09],[-2.62,-0.22],[-2.42,-0.31],[-2.24,-0.38],[-2.05,-0.41],[-1.87,-0.41],[-1.69,-0.39],[-1.51,-0.35],[-1.34,-0.29],[-1.18,-0.23],[-1.02,-0.16],[-0.86,-0.09],[-0.72,-0.01],[-0.58,0.05],[-0.44,0.11],[-0.32,0.15],[-0.2,0.18],[-0.1,0.2],[0.0,0.21],[0.09,0.2]],"kind":"line"},{"points":[[2.0,0.0],[1.97,0.078],[1.879,0.153],[1.732,0.224],[1.532,0.287],[1.286,0.343],[1.0,0.387],[0.684,0.42],[0.347,0.44],[0.0,0.447],[-0.347,0.44],[-0.684,0.42],[-1.0,0.387],[-1.286,0.343],[-1.532,0.287],[-1.732,0.224],[-1.879,0.153],[-1.97,0.078],[-2.0,0.0],[-1.97,-0.078],[-1.879,-0.153],[-1.732,-0.224],[-1.532,-0.287],[-1.286,-0.343],[-1.0,-0.387],[-0.684,-0.42],[-0.347,-0.44],[-0.0,-0.447],[0.347,-0.44],[0.684,-0.42],[1.0,-0.387],[1.286,-0.343],[1.532,-0.287],[1.732,-0.224],[1.879,-0.153],[1.97,-0.078],[2.0,-0.0]],"kind":"line","style":"dashed"},{"points":[[4.123,0.0],[4.06,0.16],[3.874,0.315],[3.571,0.461],[3.158,0.593],[2.65,0.706],[2.062,0.798],[1.41,0.866],[0.716,0.908],[0.0,0.922],[-0.716,0.908],[-1.41,0.866],[-2.062,0.798],[-2.65,0.706],[-3.158,0.593],[-3.571,0.461],[-3.874,0.315],[-4.06,0.16],[-4.123,0.0],[-4.06,-0.16],[-3.874,-0.315],[-3.571,-0.461],[-3.158,-0.593],[-2.65,-0.706],[-2.062,-0.798],[-1.41,-0.866],[-0.716,-0.908],[-0.0,-0.922],[0.716,-0.908],[1.41,-0.866],[2.062,-0.798],[2.65,-0.706],[3.158,-0.593],[3.571,-0.461],[3.874,-0.315],[4.06,-0.16],[4.123,-0.0]],"kind":"line","style":"dashed"}],"marks":[{"at":[0,0],"label":"minimum"},{"at":[-4,1],"label":"start"}],"steps":[{"series":[{"label":"SGD (lr 0.09)","points":[[-4.0,1.0],[-3.64,-0.8],[-3.31,0.64],[-3.01,-0.51]],"kind":"line"},{"label":"Momentum (lr 0.03, β 0.8)","points":[[-4.0,1.0],[-3.88,0.4],[-3.67,-0.32],[-3.39,-0.7]],"kind":"line"},{"label":"Adam (lr 0.2)","points":[[-4.0,1.0],[-3.8,0.8],[-3.6,0.6],[-3.4,0.41]],"kind":"line"},{"points":[[2.0,0.0],[1.97,0.078],[1.879,0.153],[1.732,0.224],[1.532,0.287],[1.286,0.343],[1.0,0.387],[0.684,0.42],[0.347,0.44],[0.0,0.447],[-0.347,0.44],[-0.684,0.42],[-1.0,0.387],[-1.286,0.343],[-1.532,0.287],[-1.732,0.224],[-1.879,0.153],[-1.97,0.078],[-2.0,0.0],[-1.97,-0.078],[-1.879,-0.153],[-1.732,-0.224],[-1.532,-0.287],[-1.286,-0.343],[-1.0,-0.387],[-0.684,-0.42],[-0.347,-0.44],[-0.0,-0.447],[0.347,-0.44],[0.684,-0.42],[1.0,-0.387],[1.286,-0.343],[1.532,-0.287],[1.732,-0.224],[1.879,-0.153],[1.97,-0.078],[2.0,-0.0]],"kind":"line","style":"dashed"},{"points":[[4.123,0.0],[4.06,0.16],[3.874,0.315],[3.571,0.461],[3.158,0.593],[2.65,0.706],[2.062,0.798],[1.41,0.866],[0.716,0.908],[0.0,0.922],[-0.716,0.908],[-1.41,0.866],[-2.062,0.798],[-2.65,0.706],[-3.158,0.593],[-3.571,0.461],[-3.874,0.315],[-4.06,0.16],[-4.123,0.0],[-4.06,-0.16],[-3.874,-0.315],[-3.571,-0.461],[-3.158,-0.593],[-2.65,-0.706],[-2.062,-0.798],[-1.41,-0.866],[-0.716,-0.908],[-0.0,-0.922],[0.716,-0.908],[1.41,-0.866],[2.062,-0.798],[2.65,-0.706],[3.158,-0.593],[3.571,-0.461],[3.874,-0.315],[4.06,-0.16],[4.123,-0.0]],"kind":"line","style":"dashed"}],"note":"3 steps: SGD bounces across the steep w₂ walls; momentum and Adam start smoothly."},{"series":[{"label":"SGD (lr 0.09)","points":[[-4.0,1.0],[-3.64,-0.8],[-3.31,0.64],[-3.01,-0.51],[-2.74,0.41],[-2.5,-0.33],[-2.27,0.26],[-2.07,-0.21],[-1.88,0.17]],"kind":"line"},{"label":"Momentum (lr 0.03, β 0.8)","points":[[-4.0,1.0],[-3.88,0.4],[-3.67,-0.32],[-3.39,-0.7],[-3.06,-0.59],[-2.71,-0.14],[-2.35,0.3],[-1.99,0.47],[-1.64,0.33]],"kind":"line"},{"label":"Adam (lr 0.2)","points":[[-4.0,1.0],[-3.8,0.8],[-3.6,0.6],[-3.4,0.41],[-3.2,0.23],[-3.01,0.06],[-2.81,-0.09],[-2.62,-0.22],[-2.42,-0.31]],"kind":"line"},{"points":[[2.0,0.0],[1.97,0.078],[1.879,0.153],[1.732,0.224],[1.532,0.287],[1.286,0.343],[1.0,0.387],[0.684,0.42],[0.347,0.44],[0.0,0.447],[-0.347,0.44],[-0.684,0.42],[-1.0,0.387],[-1.286,0.343],[-1.532,0.287],[-1.732,0.224],[-1.879,0.153],[-1.97,0.078],[-2.0,0.0],[-1.97,-0.078],[-1.879,-0.153],[-1.732,-0.224],[-1.532,-0.287],[-1.286,-0.343],[-1.0,-0.387],[-0.684,-0.42],[-0.347,-0.44],[-0.0,-0.447],[0.347,-0.44],[0.684,-0.42],[1.0,-0.387],[1.286,-0.343],[1.532,-0.287],[1.732,-0.224],[1.879,-0.153],[1.97,-0.078],[2.0,-0.0]],"kind":"line","style":"dashed"},{"points":[[4.123,0.0],[4.06,0.16],[3.874,0.315],[3.571,0.461],[3.158,0.593],[2.65,0.706],[2.062,0.798],[1.41,0.866],[0.716,0.908],[0.0,0.922],[-0.716,0.908],[-1.41,0.866],[-2.062,0.798],[-2.65,0.706],[-3.158,0.593],[-3.571,0.461],[-3.874,0.315],[-4.06,0.16],[-4.123,0.0],[-4.06,-0.16],[-3.874,-0.315],[-3.571,-0.461],[-3.158,-0.593],[-2.65,-0.706],[-2.062,-0.798],[-1.41,-0.866],[-0.716,-0.908],[-0.0,-0.922],[0.716,-0.908],[1.41,-0.866],[2.062,-0.798],[2.65,-0.706],[3.158,-0.593],[3.571,-0.461],[3.874,-0.315],[4.06,-0.16],[4.123,-0.0]],"kind":"line","style":"dashed"}],"note":"8 steps: SGD's zig-zag decays slowly; momentum builds speed along the valley floor; Adam moves diagonally, taking equal-size steps in both coordinates."},{"series":[{"label":"SGD (lr 0.09)","points":[[-4.0,1.0],[-3.64,-0.8],[-3.31,0.64],[-3.01,-0.51],[-2.74,0.41],[-2.5,-0.33],[-2.27,0.26],[-2.07,-0.21],[-1.88,0.17],[-1.71,-0.13],[-1.56,0.11],[-1.42,-0.09],[-1.29,0.07],[-1.17,-0.05],[-1.07,0.04],[-0.97,-0.04],[-0.88,0.03],[-0.8,-0.02],[-0.73,0.02],[-0.67,-0.01],[-0.61,0.01],[-0.55,-0.01],[-0.5,0.01],[-0.46,-0.01],[-0.42,0.0],[-0.38,-0.0]],"kind":"line"},{"label":"Momentum (lr 0.03, β 0.8)","points":[[-4.0,1.0],[-3.88,0.4],[-3.67,-0.32],[-3.39,-0.7],[-3.06,-0.59],[-2.71,-0.14],[-2.35,0.3],[-1.99,0.47],[-1.64,0.33],[-1.31,0.02],[-1.01,-0.24],[-0.74,-0.31],[-0.5,-0.17],[-0.29,0.04],[-0.12,0.18],[0.03,0.19],[0.14,0.08],[0.23,-0.06],[0.29,-0.13],[0.33,-0.11],[0.35,-0.03],[0.36,0.05],[0.36,0.09],[0.34,0.06],[0.32,0.01],[0.29,-0.04]],"kind":"line"},{"label":"Adam (lr 0.2)","points":[[-4.0,1.0],[-3.8,0.8],[-3.6,0.6],[-3.4,0.41],[-3.2,0.23],[-3.01,0.06],[-2.81,-0.09],[-2.62,-0.22],[-2.42,-0.31],[-2.24,-0.38],[-2.05,-0.41],[-1.87,-0.41],[-1.69,-0.39],[-1.51,-0.35],[-1.34,-0.29],[-1.18,-0.23],[-1.02,-0.16],[-0.86,-0.09],[-0.72,-0.01],[-0.58,0.05],[-0.44,0.11],[-0.32,0.15],[-0.2,0.18],[-0.1,0.2],[0.0,0.21],[0.09,0.2]],"kind":"line"},{"points":[[2.0,0.0],[1.97,0.078],[1.879,0.153],[1.732,0.224],[1.532,0.287],[1.286,0.343],[1.0,0.387],[0.684,0.42],[0.347,0.44],[0.0,0.447],[-0.347,0.44],[-0.684,0.42],[-1.0,0.387],[-1.286,0.343],[-1.532,0.287],[-1.732,0.224],[-1.879,0.153],[-1.97,0.078],[-2.0,0.0],[-1.97,-0.078],[-1.879,-0.153],[-1.732,-0.224],[-1.532,-0.287],[-1.286,-0.343],[-1.0,-0.387],[-0.684,-0.42],[-0.347,-0.44],[-0.0,-0.447],[0.347,-0.44],[0.684,-0.42],[1.0,-0.387],[1.286,-0.343],[1.532,-0.287],[1.732,-0.224],[1.879,-0.153],[1.97,-0.078],[2.0,-0.0]],"kind":"line","style":"dashed"},{"points":[[4.123,0.0],[4.06,0.16],[3.874,0.315],[3.571,0.461],[3.158,0.593],[2.65,0.706],[2.062,0.798],[1.41,0.866],[0.716,0.908],[0.0,0.922],[-0.716,0.908],[-1.41,0.866],[-2.062,0.798],[-2.65,0.706],[-3.158,0.593],[-3.571,0.461],[-3.874,0.315],[-4.06,0.16],[-4.123,0.0],[-4.06,-0.16],[-3.874,-0.315],[-3.571,-0.461],[-3.158,-0.593],[-2.65,-0.706],[-2.062,-0.798],[-1.41,-0.866],[-0.716,-0.908],[-0.0,-0.922],[0.716,-0.908],[1.41,-0.866],[2.062,-0.798],[2.65,-0.706],[3.158,-0.593],[3.571,-0.461],[3.874,-0.315],[4.06,-0.16],[4.123,-0.0]],"kind":"line","style":"dashed"}],"note":"25 steps: momentum is closest; Adam's sign-like steps of size ≈ lr make it hover once near the minimum unless lr decays."}],"caption":"Same start, same gradients, different update rules. Dashed ellipses are loss contours."}
```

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

Cost: Adam stores two extra numbers (`m`, `v`) per parameter, so weights plus optimiser state take three times the memory of the weights alone (plain SGD keeps no extra state; SGD with momentum keeps one number per parameter).

> [!MATH] Adam and why bias correction is exactly right
> With \( m_0 = v_0 = 0 \):
> $$ m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t, \quad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2, \quad \theta_t = \theta_{t-1} - \eta \frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \epsilon} $$
> Unrolling, \( m_t = (1-\beta_1)\sum_{k=1}^{t} \beta_1^{t-k} g_k \). If gradients are stationary with mean \( \mu \), then \( \mathbb{E}[m_t] = \mu\,(1-\beta_1)\sum_{k=0}^{t-1}\beta_1^{k} = \mu\,(1-\beta_1^t) \). So dividing by \( 1-\beta_1^t \) gives an unbiased estimate: \( \hat{m}_t = m_t/(1-\beta_1^t) \), and likewise \( \hat{v}_t = v_t/(1-\beta_2^t) \). With \( \beta_2 = 0.999 \), the uncorrected \( v_t \) would be 1000× too small at step 1, making the first steps up to \( \sqrt{1000} \approx 32\times \) too large.

> [!KEY]
> Adam's update \( \hat{m}/\sqrt{\hat{v}} \) is dimensionless and roughly in \( [-1, 1] \) per coordinate, so \( \eta \) is literally "how far each weight may move per step". That is why Adam needs ~1e-3 to 3e-4 while SGD on raw gradients may use 0.1.

## AdamW: decoupled weight decay

> [!DEF] Weight decay
> A technique that shrinks every weight a little toward zero at each update step, discouraging large weights so the model memorises less noise from the training data and does better on new data.
> *Example:* with learning rate 0.001 and decay 0.1, each weight is multiplied by \( 1 - 0.0001 \) every step, on top of its gradient update.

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

```diagram
{"type":"plot","title":"Linear warmup (100 steps) + cosine decay to 10% (1000 steps)","x":[0,1000],"y":[0,1.1],"xlabel":"step","ylabel":"lr / peak lr","series":[
 {"label":"warmup + cosine","fn":"x < 100 ? x/100 : 0.1 + 0.45*(1 + cos(PI*(x-100)/900))"},
 {"label":"step decay ×0.1 at 500, 800","fn":"x < 500 ? 1 : (x < 800 ? 0.1 : 0.01)","style":"dashed"}],
 "marks":[{"x":100,"label":"peak"},{"y":0.1,"label":"lr_min"}],
 "caption":"Warmup protects the fragile start; cosine spends most steps at a high LR and anneals smoothly at the end."}
```

> [!MATH] The cosine schedule
> For step \( t \) after a warmup of \( t_w \) steps and total \( T \):
> $$ \eta_t = \eta_{\min} + \tfrac{1}{2}(\eta_{\max} - \eta_{\min})\Big(1 + \cos\big(\pi \tfrac{t - t_w}{T - t_w}\big)\Big) $$
> LLM pretraining commonly uses \( \eta_{\min} = 0.1\,\eta_{\max} \). A newer alternative is **warmup-stable-decay (WSD)**: hold the peak LR flat and decay sharply only in the last ~10–20% of steps, which lets you branch checkpoints off the stable phase (introduced in MiniCPM, 2024; DeepSeek-V3 uses a similar constant-then-decay schedule).

## Gradient clipping

> [!DEF] Gradient clipping
> A safeguard applied between the backward pass and the update that caps the size of the gradient: if its overall length (norm) exceeds a threshold, it is scaled down to that threshold while keeping its direction.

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

> [!TRY] Race SGD, momentum and Adam on the elongated bowl (NumPy)
> ```python
> import numpy as np
> A = np.array([1.0, 20.0])                  # curvature: shallow w1, steep w2 (condition number 20)
> f = lambda w: 0.5 * np.sum(A * w**2)
> grad = lambda w: A * w
> def run(opt, lr, steps=25, beta=0.8):
>     w = np.array([-4.0, 1.0]); m = np.zeros(2); v = np.zeros(2)
>     for t in range(1, steps + 1):
>         g = grad(w)
>         if opt == "sgd":
>             w = w - lr * g
>         elif opt == "momentum":
>             m = beta * m + g; w = w - lr * m
>         else:                                  # Adam with bias correction
>             m = 0.9 * m + 0.1 * g; v = 0.999 * v + 0.001 * g**2
>             w = w - lr * (m / (1 - 0.9**t)) / (np.sqrt(v / (1 - 0.999**t)) + 1e-8)
>     return f(w)
> print("SGD      ", run("sgd", 0.09))        # try lr 0.11: diverges (lr > 2/20)
> print("momentum ", run("momentum", 0.03))
> print("Adam     ", run("adam", 0.2))
> ```
> Verify the stability limit: plain gradient descent on a quadratic with curvature \( \lambda \) diverges when \( \eta > 2/\lambda \). Here \( \lambda_{\max} = 20 \), so 0.1 is the edge.

## Pitfalls

> [!PITFALL]
> - Calling `sched.step()` before `opt.step()` (PyTorch warns; the first lr is skipped).
> - Clipping before `backward()` (nothing to clip) or after `step()` (too late).
> - Using `Adam(weight_decay=...)` and expecting AdamW behaviour. They differ.
> - Re-using a learning rate across optimisers: good SGD learning rates (0.1) are far too large for Adam.
> - Applying weight decay to biases and normalisation gains. Standard recipes (GPT-2, LLaMA codebases) put them in a no-decay parameter group.

> [!DEEP] What experts know about optimisation dynamics
> **Stability threshold and edge of stability.** On a quadratic, gradient descent is stable only if \( \eta < 2/\lambda_{\max} \), where \( \lambda_{\max} \) is the largest Hessian eigenvalue ("sharpness"). Cohen et al. (2021) found that full-batch training of real nets *drives* sharpness up until it reaches \( 2/\eta \), then hovers there while the loss keeps decreasing non-monotonically: the **edge of stability**. Adam shows an analogous adaptive edge (Cohen et al., 2022). Consequence: the learning rate implicitly selects how sharp a region you can live in, which links LR to generalisation.
>
> **Gradient noise scale and critical batch size.** McCandlish et al. (2018) define \( B_{\text{noise}} = \operatorname{tr}(\Sigma)/\lVert G \rVert^2 \) (per-example gradient variance over squared mean gradient). Below it, doubling the batch nearly halves the steps needed (perfect scaling); above it, returns diminish. \( B_{\text{noise}} \) grows as loss falls, which is why large-model runs ramp batch size up during training.
>
> **Scaling rules.** For SGD, the linear scaling rule (Goyal et al., 2017: ImageNet in one hour) multiplies LR by \( k \) when batch grows by \( k \), with warmup. For Adam a square-root rule (\( \eta \propto \sqrt{B} \)) is closer (Malladi et al., 2022), up to the critical batch size.
>
> **Adam vs SGD generalisation.** Wilson et al. (2017) showed adaptive methods can find solutions that generalise worse on vision tasks, and well-tuned SGD+momentum is still competitive for CNNs. For Transformers, Adam wins decisively; explanations include heavy-tailed gradient noise (Zhang et al., 2020) and heavy-tailed class imbalance in token frequencies, which hurts SGD on rare classes (Kunstner et al., 2024). Adam also can fail to converge on contrived problems (Reddi et al., 2018, AMSGrad), rarely an issue in practice.
>
> **μP and LR transfer.** Under standard parameterisation the best LR shifts as width grows, so tuning a small model does not transfer. Maximal Update Parametrisation (Yang and Hu, 2021; Tensor Programs V, 2022) rescales per-layer init and LR (for Adam, hidden-layer LR \( \propto 1/\text{width} \)) so that every layer's features move by \( \Theta(1) \) per step at any width; then hyperparameters tuned on a small proxy transfer to the large model.
>
> **Beyond Adam.** Lion (Chen et al., 2023) uses only the sign of a momentum (half Adam's memory). Shampoo and SOAP precondition with per-layer matrix statistics; Muon (Jordan, 2024) orthogonalises each weight matrix's momentum update with Newton-Schulz iterations and was scaled to large LLMs by Moonshot AI (2025). Adafactor and 8-bit Adam cut optimiser memory.

### Interview angle

"Explain Adam" is very common: say momentum on the gradient, per-parameter scaling by RMS of past gradients, bias correction because the averages start at zero. Follow-ups: "Adam vs AdamW?" (decoupled decay), "Why warmup?" (unreliable early statistics and large early gradients), "Adam's memory cost?" (two extra states per parameter).

> [!INTERVIEW]
> Quantify memory to stand out: mixed-precision Adam training costs about 16 bytes per parameter (2 bf16 weights + 2 bf16 grads + 4 fp32 master weights + 4 + 4 for \( m, v \)), so a 7B model needs ~112 GB before activations. That number motivates ZeRO/FSDP sharding, 8-bit optimisers, and LoRA.

> [!REMEMBER]
> - Momentum cancels zig-zags; Adam = momentum + per-parameter RMS scaling + bias correction \( 1/(1-\beta^t) \).
> - AdamW decouples weight decay; warmup + cosine (or WSD) is the default schedule.
> - Clip global grad norm after `backward()`, before `step()`; GD is unstable above \( \eta = 2/\lambda_{\max} \).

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
- Edge of stability :: Full-batch GD raises Hessian sharpness until it hovers at 2/lr while loss keeps (non-monotonically) falling (Cohen et al., 2021).
- Gradient noise scale :: tr(Σ)/|G|²; batch sizes below it scale almost perfectly, above it give diminishing returns.
- μP (Maximal Update Parametrisation) :: Width-aware init/LR scaling so hyperparameters tuned on a small model transfer to a wide one.

# Weight initialisation and normalisation layers
<!-- mins: 14 | tags: deep-learning, initialisation, batchnorm, layernorm, rmsnorm -->

> [!TLDR]
> Every layer multiplies the signal's variance by about \( n_{in}\operatorname{Var}(w) \) (halved by ReLU), so across 50 layers a factor slightly off 1 explodes or vanishes. Initialisation picks \( \operatorname{Var}(w) \) to make that factor 1 (Xavier for tanh, He for ReLU); normalisation layers re-standardise activations during training. BatchNorm averages over the batch (CNNs), LayerNorm and RMSNorm over each example's features (Transformers, LLMs).

> [!DEF] Weight initialisation
> The choice of the random values a network's weights start from before training. Its main job is to set their scale so signals neither blow up nor die out as they pass through many layers, and to make neurons differ from one another (symmetry breaking).

> [!DEF] Variance
> A measure of spread: the average squared distance of a random quantity's values from their mean. Its square root is the standard deviation (std), which is in the same units as the values.
> *Example:* the values 1, 3 have mean 2 and variance \( ((1-2)^2+(3-2)^2)/2 = 1 \).

> [!DEF] Batch normalization (BatchNorm)
> A layer that standardises each feature to zero mean and unit variance using statistics computed across the examples in the current mini-batch, then rescales and shifts it with two learned numbers per feature. At inference it uses running averages saved during training.

> [!DEF] Layer normalization (LayerNorm)
> A layer that standardises each example on its own, using the mean and variance of that example's features, then applies a learned per-feature scale and shift; it behaves identically in training and inference and does not depend on batch size.
> *Example:* \( [1,2,3,6] \) becomes about \( [-1.07, -0.53, 0, 1.60] \) before the learned scale and shift.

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

> [!MATH] Signal propagation through ReLU layers
> For \( z_j = \sum_{i=1}^{n_{in}} w_{ji} x_i \) with i.i.d. zero-mean \( w \), independent of \( x \): \( \operatorname{Var}(z_j) = n_{in}\operatorname{Var}(w)\,\mathbb{E}[x_i^2] \). If \( x = \text{ReLU}(z') \) with \( z' \) symmetric around 0, then \( \mathbb{E}[x^2] = \tfrac12 \operatorname{Var}(z') \). So per layer
> $$ \operatorname{Var}(z^{(l)}) = \tfrac{1}{2}\, n_{in} \operatorname{Var}(w)\, \operatorname{Var}(z^{(l-1)}) \;\Rightarrow\; \operatorname{Var}(w) = \frac{2}{n_{in}} \text{ (He) keeps it constant.} $$
> The backward pass gives the same condition with \( n_{out} \) in place of \( n_{in} \); Glorot's \( 2/(n_{in}+n_{out}) \) averages the two (for tanh, without the ReLU factor of 1/2).

```diagram
{"type":"plot","title":"Activation scale vs depth (512-wide ReLU net)","x":[0,20],"y":[-10,10],"xlabel":"layer","ylabel":"log₁₀ std of activations","series":[
 {"label":"std = 1: ×16 per layer","fn":"1.204*x"},
 {"label":"std = 0.01: ×0.16 per layer","fn":"-0.796*x"},
 {"label":"Xavier 1/n with ReLU: ×0.71","fn":"-0.1505*x","style":"dashed"},
 {"label":"He 2/n: ×1","fn":"0*x"}],
 "marks":[{"y":0}],
 "caption":"Per-layer gain is √(n·Var(w)/2). Only He init keeps the gain at exactly 1 for ReLU; everything else is exponential."}
```

> [!ANALOGY]
> A 50-person game of telephone where each person repeats the message at 1.1× volume ends in screaming; at 0.9× it ends in silence. Initialisation tunes each person's volume knob to exactly 1×; normalisation adds a sound engineer after every few people who resets the level.

## Xavier (Glorot) and He (Kaiming)

> [!DEF] Xavier initialisation (Glorot init)
> A weight initialisation for tanh or sigmoid layers that draws weights with variance \( 2/(n_{in}+n_{out}) \), a compromise that keeps both the forward signal and the backward gradient at roughly constant scale.

> [!DEF] He initialisation (Kaiming init)
> A weight initialisation for layers followed by ReLU that draws weights with variance \( 2/n_{in} \), where \( n_{in} \) is the number of inputs to each neuron; the factor 2 compensates for ReLU zeroing about half its inputs, keeping the signal's scale constant across layers.
> *Example:* for 512 inputs, the weight standard deviation is \( \sqrt{2/512} = 0.0625 \).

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

> [!TRY] The same experiment in NumPy, plus the BN vs LN axis check
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> x = rng.normal(size=(1000, 512))                         # unit-variance inputs
> for name, std in [("std=1", 1.0), ("std=0.01", 0.01), ("Xavier 1/n", (1/512)**0.5), ("He 2/n", (2/512)**0.5)]:
>     h, trace = x, []
>     with np.errstate(over="ignore", invalid="ignore"):
>         for layer in range(50):                          # 50 Linear+ReLU layers, no bias
>             h = np.maximum(h @ (rng.normal(size=(512, 512)) * std), 0)
>             if layer in (0, 9, 49): trace.append(f"{h.std():.2e}")
>     print(f"{name:11s} std after layers 1/10/50: {trace}")
> A = rng.normal(3, 5, size=(32, 4))                       # (N, D)
> bn = (A - A.mean(0)) / np.sqrt(A.var(0) + 1e-5)          # stats per column (over N)
> ln = (A - A.mean(1, keepdims=True)) / np.sqrt(A.var(1, keepdims=True) + 1e-5)  # per row (over D)
> print("BN column means ~0:", np.allclose(bn.mean(0), 0), " LN row means ~0:", np.allclose(ln.mean(1), 0))
> ```
> Expect std=1 to reach ~1e59, std=0.01 ~1e-40, Xavier to fade to ~1e-8 (it ignores ReLU's halving) and He to stay order 1.

## Normalisation layers: the idea

Even with good init, the distribution of each layer's inputs drifts as earlier layers' weights change. Normalisation layers re-standardise activations inside the network on every forward pass, then let the model rescale with learned parameters.

General form:

```text
x_hat = (x - mean) / sqrt(var + eps)
y = gamma * x_hat + beta         gamma, beta learned, one per feature
```

The difference between variants is **which numbers the mean and variance are computed over**.

```diagram
{"type":"matrix","title":"Same (N=4, D=4) activations, different statistics axes","items":[
 {"label":"BatchNorm: per feature, over N","values":[[1,5,0,2],[3,1,2,2],[5,3,1,6],[3,7,1,2]],"rows":["ex1","ex2","ex3","ex4"],"hl":[[0,1],[1,1],[2,1],[3,1]]},
 {"label":"LayerNorm: per example, over D","values":[[1,5,0,2],[3,1,2,2],[5,3,1,6],[3,7,1,2]],"hl":[[2,0],[2,1],[2,2],[2,3]]}],
 "caption":"BatchNorm's highlighted column (feature 2: mean 4) needs the other examples; LayerNorm's highlighted row (ex3: mean 3.75) needs only itself."}
```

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

> [!MATH] BatchNorm forward and a backward sketch
> For one feature over a batch \( x_1..x_N \): \( \mu = \frac1N\sum_i x_i \), \( \sigma^2 = \frac1N\sum_i (x_i-\mu)^2 \), \( \hat{x}_i = (x_i-\mu)/\sqrt{\sigma^2+\epsilon} \), \( y_i = \gamma \hat{x}_i + \beta \). Given upstream \( \bar{y}_i \): \( \bar{\gamma} = \sum_i \bar{y}_i \hat{x}_i \), \( \bar{\beta} = \sum_i \bar{y}_i \), and with \( \bar{\hat{x}}_i = \gamma \bar{y}_i \):
> $$ \bar{x}_i = \frac{1}{\sqrt{\sigma^2+\epsilon}}\Big(\bar{\hat{x}}_i - \frac{1}{N}\sum_j \bar{\hat{x}}_j - \hat{x}_i\,\frac{1}{N}\sum_j \bar{\hat{x}}_j \hat{x}_j\Big) $$
> Read it as: scale the incoming gradient, then **project out** its mean and its component along \( \hat{x} \). Because \( \mu \) and \( \sigma \) depend on every example, each example's gradient depends on the whole batch; that coupling is both BatchNorm's regularising noise and its small-batch weakness.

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

> [!DEF] Root-mean-square normalization (RMSNorm)
> A simplified LayerNorm that divides each example's feature vector by the square root of the mean of its squared entries and multiplies by a learned per-feature scale, skipping the mean subtraction and the learned shift.
> *Example:* \( [1,2,3,6] \) has RMS \( \sqrt{12.5}\approx 3.54 \), giving about \( [0.28, 0.57, 0.85, 1.70] \).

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

> [!PITFALL]
> - Zero init for all weights (symmetry never breaks). Zero init for biases is fine.
> - Running BatchNorm evaluation in train mode: predictions change with batch composition.
> - BatchNorm with batch size 1 or 2: statistics are meaningless; use GroupNorm or LayerNorm.
> - Normalising over the wrong axis in hand-written code (check the `dim`).
> - Multi-GPU BatchNorm computes statistics per GPU; with small per-GPU batches use `SyncBatchNorm`.

> [!KEY]
> Init sets the starting scale; normalisation enforces scale during training. With normalisation the network becomes scale-invariant in the preceding weights, so their norm stops mattering for the function but still matters for the *effective learning rate*.

> [!DEEP] Initialisation theory and what BatchNorm really does
> **Beyond variance: dynamical isometry.** Matching variance keeps the *average* gain at 1, but the singular values of the input-output Jacobian can still spread out with depth. Saxe et al. (2014) and Pennington et al. (2017) showed that orthogonal init with tanh can make *all* singular values near 1 ("dynamical isometry"), letting 10,000-layer vanilla CNNs train (Xiao et al., 2018). ReLU nets cannot achieve it, one reason residual connections matter.
>
> **Residual-aware init.** In a residual stack \( x_{l+1} = x_l + F(x_l) \), variances add, so the output grows with depth. Fixes: scale the last layer of each branch by \( 1/\sqrt{2L} \) (GPT-2), zero-init the last BatchNorm gamma in each ResNet block (Goyal et al., 2017) so every block starts as identity, or Fixup (Zhang et al., 2019), which trains 10,000-layer ResNets without any normalisation.
>
> **Why BatchNorm works.** The original "reduces internal covariate shift" story is weak: Santurkar et al. (2018) injected noise after BN to *increase* shift and training was still fast. The better explanation is that BN makes the loss smoother (smaller gradient Lipschitz constant), allowing larger learning rates. BN also auto-tunes the effective learning rate: since the output is invariant to scaling \( w \), the gradient is orthogonal to \( w \) and shrinks like \( 1/\lVert w \rVert \); weight decay keeps \( \lVert w \rVert \) small and so keeps the effective LR up (van Laarhoven, 2017; Li and Arora, 2020).
>
> **Noise as regulariser.** BN's batch-dependent statistics add example-dependent noise, a mild regulariser; it is why BN nets often need less dropout. "Ghost batch norm" deliberately computes stats over small virtual batches to keep this noise at large batch sizes.
>
> **Normaliser-free nets.** NFNets (Brock et al., 2021) reach strong ImageNet accuracy without BN using scaled weight standardisation and adaptive gradient clipping, showing that BN's benefits can be engineered separately.
>
> **Standard deviation 0.02.** GPT-style models use \( \mathcal{N}(0, 0.02^2) \) regardless of width; that is roughly \( 1/\sqrt{d} \) for \( d \approx 2500 \). At very different widths it is mis-scaled, which is part of what μP fixes.

### Interview angle

"BatchNorm vs LayerNorm, and why do transformers use LayerNorm?" LayerNorm is per-example, independent of batch size and sequence padding, identical at train and test time. Follow-ups: "What does BatchNorm do at inference?" (running statistics) and "Why He init for ReLU?" (ReLU halves variance, so double it).

> [!INTERVIEW]
> If asked "why does BatchNorm help?", mention both stories and pick a side: the original internal-covariate-shift claim, and the better-supported loss-smoothing / effective-learning-rate explanation (Santurkar et al., 2018). Showing you know the folklore was revised is exactly the "most knowledgeable person in the room" signal.

> [!REMEMBER]
> - He init \( \operatorname{Var}(w) = 2/n_{in} \) for ReLU; Xavier \( 2/(n_{in}+n_{out}) \) for tanh; never all zeros.
> - BatchNorm: stats over the batch per feature, running stats in `eval()`; LayerNorm/RMSNorm: per example.
> - RMSNorm drops mean-centring and beta; it is the LLM default.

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
- Why BatchNorm helps (modern view) :: Smooths the loss landscape and auto-tunes the effective learning rate via scale invariance, allowing larger LRs.
- Zero-init residual trick :: Initialise the last BN gamma (or output projection) of each residual branch to 0 so blocks start as identity.

# Regularisation in deep learning
<!-- mins: 12 | tags: deep-learning, regularisation, dropout, weight-decay, augmentation -->

> [!TLDR]
> Regularisation is anything that shrinks the train/validation gap without simply weakening the model. In deep learning the main tools are data augmentation (encode invariances), weight decay (prefer small weights), dropout (train an implicit ensemble of thinned networks), early stopping, and label smoothing. More data beats all of them; huge LLM pretraining runs use almost none because they rarely see an example twice.

> [!DEF] Overfitting
> When a model fits the noise and quirks of its training data as well as the real pattern, so its error on the training data is low but its error on new data is much higher.
> *Example:* 100% training accuracy but 70% on held-out images.

> [!DEF] Regularisation
> Any change to the model, data or training procedure that aims to reduce error on new data (generalisation) rather than on the training data, usually by discouraging the model from memorising its training examples.
> *Example:* weight decay, dropout, data augmentation and early stopping.

> [!DEF] Dropout
> A regularisation layer that, during training only, sets each activation to zero at random with probability \( p \) and scales the survivors by \( 1/(1-p) \); at inference it does nothing. Each step therefore trains a different random sub-network.

> [!DEF] Data augmentation
> Enlarging the training set on the fly by applying random transformations to existing examples that leave their labels unchanged, which teaches the model to ignore those variations.
> *Example:* random crops, horizontal flips and colour jitter on photos of cats.

## The problem

> [!DEF] Validation set
> A portion of labelled data held out from training and used only to measure how well the model does on unseen examples, so you can compare settings and detect overfitting. A separate test set is kept for the final, untouched evaluation.

Deep networks have enough parameters to memorise the training set, including its noise. A model at 100% training accuracy and 70% validation accuracy has **overfit**. Regularisation is anything that reduces the gap between training and validation performance without just making the model weaker.

From classic ML you know L2 regularisation and the bias-variance trade-off. Deep learning adds a few specific tools.

## Dropout

During training, each activation is zeroed independently with probability `p` (commonly 0.1 to 0.5). Every forward pass uses a different random "thinned" network.

```diagram
{"type":"nn","title":"Dropout: a different thinned network every step","layers":[{"n":4,"label":"input"},{"n":6,"label":"hidden 1 (all 6)"},{"n":6,"label":"hidden 2 (all 6)"},{"n":2,"label":"logits"}],
 "steps":[
  {"layers":[{"n":4,"label":"input"},{"n":3,"label":"kept 3 of 6","hl":true},{"n":4,"label":"kept 4 of 6","hl":true},{"n":2,"label":"logits"}],"note":"Training step 1, p = 0.5: a random half of the hidden units is zeroed; survivors are scaled by 1/(1−p) = 2."},
  {"layers":[{"n":4,"label":"input"},{"n":4,"label":"kept 4 of 6","hl":true},{"n":2,"label":"kept 2 of 6","hl":true},{"n":2,"label":"logits"}],"note":"Training step 2: a different mask, so a different sub-network gets this gradient update. All sub-networks share weights."},
  {"layers":[{"n":4,"label":"input"},{"n":6,"label":"hidden 1 (all 6)"},{"n":6,"label":"hidden 2 (all 6)"},{"n":2,"label":"logits"}],"note":"model.eval(): dropout is the identity. The full network approximates the average of all 2^12 thinned networks."}],
 "caption":"No unit can count on a particular partner being present, so features become redundant and robust."}
```

> [!ANALOGY]
> Dropout is a team where random members call in sick every day. Nobody can be the single point of failure, so knowledge spreads across the team. On match day (eval) everybody shows up, and the team is stronger than any one day's line-up.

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

> [!MATH] Why inverted dropout preserves the mean
> With mask \( m_i \sim \text{Bernoulli}(1-p) \) and output \( \tilde{h}_i = \frac{m_i}{1-p} h_i \): \( \mathbb{E}[\tilde{h}_i] = \frac{(1-p)}{1-p} h_i = h_i \). The variance is \( \frac{p}{1-p}h_i^2 \), which is the injected noise. Mean preserved, variance not: this mismatch is why dropout placed *before* a BatchNorm layer can shift its running statistics between train and eval (Li et al., 2019).

## Weight decay

Add a penalty `(lambda / 2) * sum(w^2)` to the loss. Its gradient is `lambda * w`, so each step shrinks every weight a little:

```text
w = w - lr * (g + lambda * w) = (1 - lr * lambda) * w - lr * g
```

Smaller weights mean smoother functions that are less able to fit noise. In PyTorch this is the optimiser's `weight_decay` argument. With Adam, use **AdamW** (previous lesson). Biases and normalisation `gamma`/`beta` are usually excluded from decay in transformer training.

> [!KEY] Weight decay is a prior
> Minimising \( \mathcal{L}(\theta) + \frac{\lambda}{2}\lVert\theta\rVert^2 \) is MAP estimation with a Gaussian prior \( \theta \sim \mathcal{N}(0, \lambda^{-1} I) \) (for a negative log-likelihood loss). Every regulariser is a statement about which functions you believe in before seeing data.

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

> [!DEF] Early stopping
> A regularisation method that monitors validation loss during training, halts once it has stopped improving for a set number of epochs (the patience), and keeps the weights from the best epoch.

Track validation loss each epoch. When it stops improving for `patience` epochs, stop and restore the best checkpoint. Simple and almost free.

```diagram
{"type":"plot","title":"Early stopping: keep the checkpoint at the validation minimum","x":[0,60],"y":[0,2.4],"xlabel":"epoch","ylabel":"loss","series":[
 {"label":"train loss","fn":"2*exp(-x/10) + 0.1"},
 {"label":"validation loss","fn":"2*exp(-x/10) + 0.25 + 0.0004*x^2"}],
 "marks":[{"x":24,"label":"best checkpoint"},{"x":29,"label":"stop (patience 5)"}],
 "caption":"After epoch ~24 the model starts fitting noise: training loss keeps falling while validation loss rises."}
```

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

> [!DEF] Label smoothing
> A regularisation trick for classification that replaces the hard target (probability 1 on the true class, 0 elsewhere) with a softened one, moving a small share \( \varepsilon \) of the probability onto the other classes, so the model is discouraged from becoming over-confident.
> *Example:* with \( \varepsilon = 0.1 \) and 10 classes, PyTorch's target is 0.91 for the true class and 0.01 for each other class.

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

> [!TRY] Dropout's expectation and weight decay's rescue, in NumPy
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> # 1) inverted dropout keeps the expectation
> h, p = np.array([1., 2., 3., 4.]), 0.5
> masks = rng.random((100000, 4)) > p                       # keep with prob 1-p
> print("mean of dropped-out h:", np.round((h * masks / (1 - p)).mean(0), 3))   # ~[1 2 3 4]
> # 2) weight decay on an over-parameterised model: 15 points, degree-14 polynomial
> x = np.sort(rng.uniform(-1, 1, 15)); y = np.sin(3 * x) + rng.normal(0, 0.2, 15)
> xv = np.linspace(-1, 1, 200);       yv = np.sin(3 * xv)
> F = lambda x: np.vander(x, 15, increasing=True)          # features 1, x, ..., x^14
> for lam in [0.0, 1e-4, 1e-2, 1.0]:
>     w = np.linalg.solve(F(x).T @ F(x) + lam * np.eye(15), F(x).T @ y)   # ridge = L2 / weight decay
>     tr = np.mean((F(x) @ w - y) ** 2); va = np.mean((F(xv) @ w - yv) ** 2)
>     print(f"lambda={lam:<7} train MSE {tr:.3f}  val MSE {va:.3g}  |w|={np.linalg.norm(w):.3g}")
> ```
> Without decay the model interpolates the noise with gigantic weights and validation error explodes; a tiny \( \lambda \) shrinks \( \lVert w \rVert \) by orders of magnitude and fixes it.

## Pitfalls

> [!PITFALL]
> - Forgetting `model.eval()` at test time: dropout keeps zeroing activations, predictions are noisy and worse.
> - Augmenting the validation or test set with random transforms.
> - Applying dropout and heavy weight decay to a model that is **underfitting**. Regularise only when there is a train/val gap.
> - Very large dropout in modern large models: big LLM pre-training runs often use dropout 0, relying on huge data instead.

> [!DEEP] What regularisation means once models are huge
> **Implicit regularisation of SGD.** Smith et al. (2021) showed that SGD with finite learning rate \( \eta \) follows, to first order, gradient flow on a modified loss \( \mathcal{L} + \frac{\eta}{4}\,\mathbb{E}_k\lVert\nabla\hat{\mathcal{L}}_k\rVert^2 \), where \( \hat{\mathcal{L}}_k \) is the loss on mini-batch \( k \): it implicitly penalises mini-batch gradient norms (whose variance part grows like \( 1/B \)), preferring flatter regions. Large LR and small batch strengthen this, which is why the LR/batch ratio affects generalisation, not just speed.
>
> **Dropout as approximate Bayesian inference.** Gal and Ghahramani (2016) showed a dropout net approximates a deep Gaussian process; keeping dropout on at test time and averaging \( T \) stochastic passes (**MC dropout**) gives cheap uncertainty estimates.
>
> **Label smoothing has costs.** Müller et al. (2019): it improves calibration and accuracy but clusters penultimate features tightly, erasing the "dark knowledge" in non-target logits, so smoothed teachers distil worse.
>
> **Mixup as vicinal risk minimisation.** Zhang et al. (2018): training on \( \lambda x_i + (1-\lambda)x_j \) with mixed labels encourages linear behaviour between examples, improving robustness and calibration.
>
> **Classical vs modern view.** Classic theory says regularise to stay on the left of the U-shaped bias-variance curve. Very large nets interpolate (zero training error) yet generalise, and test error can *drop again* past the interpolation point: **double descent** (Belkin et al., 2019; Nakkiran et al., 2020). Explicit regularisation then mainly smooths the peak. The lesson "Loss landscapes, generalization and double descent in deep nets" treats this fully.
>
> **Weight decay in normalised nets** acts less as a capacity penalty and more as a learning-rate controller (scale invariance, see the init/normalisation lesson). In LLMs, AdamW decay of 0.1 mostly improves optimisation stability and late-training loss.

### Interview angle

"How does dropout work, and what changes at test time?" Mention inverted scaling by `1/(1-p)` in training and identity at eval. Follow-up: "How would you reduce overfitting?" Give an ordered list: more data or augmentation, weight decay, dropout, early stopping, smaller model, and check for train/val leakage.

> [!INTERVIEW]
> A sharp follow-up is "why don't LLMs use dropout?" Answer: single-epoch pretraining on trillions of tokens means the model almost never sees the same example twice, so overfitting is not the bottleneck; dropout would just waste capacity and compute. Dropout returns in fine-tuning on small datasets (e.g. LoRA dropout).

> [!REMEMBER]
> - Dropout: zero with prob p, scale survivors by 1/(1−p), identity at eval; `model.eval()` matters.
> - Weight decay = Gaussian prior; with Adam use AdamW; exclude biases and norms.
> - Augmentation encodes invariances; more data beats every regulariser; regularise only when there is a gap.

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
- MC dropout :: Keep dropout on at test time and average several passes to estimate predictive uncertainty (Gal and Ghahramani, 2016).
- Implicit regularisation of SGD :: Finite-LR SGD effectively adds a gradient-norm penalty, biasing toward flat minima (Smith et al., 2021).

# PyTorch 1: tensors, broadcasting and autograd
<!-- mins: 14 | tags: pytorch, tensors, broadcasting, autograd -->

> [!TLDR]
> A PyTorch tensor is a typed, device-placed view (shape + strides) over flat storage, so transposes and slices are free metadata changes. Broadcasting stretches size-1 dimensions from the right without copying. Setting `requires_grad=True` turns on the micrograd idea for whole arrays: operations are recorded, `backward()` fills `.grad` (accumulating), and `no_grad`/`detach` switch it off.

> [!DEF] PyTorch
> An open-source Python deep learning library (originally from Meta) that provides GPU-capable tensors, automatic differentiation, ready-made layers and optimisers. It builds the computation graph as your Python code runs (define-by-run), so ordinary loops and if-statements just work.

> [!DEF] Stride
> For one dimension of a tensor, the number of elements to skip in the underlying flat memory to move one step along that dimension. Shape plus strides tell the library how to read a flat buffer as a multi-dimensional array.
> *Example:* a contiguous (2, 3) tensor has strides (3, 1); its transpose has strides (1, 3) over the same memory.

> [!DEF] Data type (dtype)
> The numeric format every element of a tensor is stored in, which fixes its size in bytes, its range and its precision.
> *Example:* `float32` (4 bytes, the default for weights), `bfloat16` (2 bytes), `int64` (8 bytes, for labels).

> [!DEF] Device
> The piece of hardware whose memory holds a tensor and whose processor runs operations on it, such as the CPU or a particular GPU (`cuda:0`). All tensors in one operation must be on the same device.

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

```diagram
{"type":"array","title":"One storage, two views: s (2×3) and s.t() (3×2)","rows":[{"label":"storage","cells":[0,1,2,3,4,5]}],
 "pointers":[{"at":0,"label":"s[0,0]"}],
 "steps":[
  {"rows":[{"label":"storage","cells":[0,1,2,3,4,5],"hl":[0,1,2]}],"pointers":[{"at":0,"label":"row 0"}],"note":"s has strides (3, 1): row 0 of s is elements 0, 1, 2, adjacent in memory (contiguous)."},
  {"rows":[{"label":"storage","cells":[0,1,2,3,4,5],"hl":[3,4,5]}],"pointers":[{"at":3,"label":"row 1"}],"note":"Row 1 starts 3 elements later: that is the first stride."},
  {"rows":[{"label":"storage","cells":[0,1,2,3,4,5],"hl":[0,3]}],"pointers":[{"at":0,"label":"t row 0"}],"note":"s.t() has strides (1, 3): its row 0 is elements 0 and 3, jumping by 3. Same storage, no copy, but not contiguous."},
  {"rows":[{"label":"storage","cells":[0,1,2,3,4,5],"hl":[1,4]}],"pointers":[{"at":1,"label":"t row 1"}],"note":"So s.t().view(6) fails; .contiguous() or .reshape() copies into a fresh row-major block."}],
 "caption":"Shape and strides are a lens over flat memory; many ops just swap lenses."}
```

> [!ANALOGY]
> Storage is a bookshelf with numbered slots; shape and strides are reading instructions ("every 3rd book is a new row"). Transposing hands you different instructions for the same shelf. `contiguous()` is reshelving the books so the new instructions become "read left to right".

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

> [!DEF] In-place operation
> An operation that overwrites the contents of an existing tensor instead of returning a new one; in PyTorch its name ends in an underscore. It saves memory but can destroy values autograd saved for the backward pass.
> *Example:* `x.add_(1)` changes `x` itself; `x + 1` makes a new tensor.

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

```diagram
{"type":"matrix","title":"Broadcasting (3, 1) + (1, 4) → (3, 4)","items":[
 {"label":"col (3×1)","values":[[0],[10],[20]],"hl":[[1,0]]},
 {"label":"row (1×4)","values":[[1,2,3,4]],"hl":[[0,2]]},
 {"label":"result (3×4)","values":[[1,2,3,4],[11,12,13,14],[21,22,23,24]],"hl":[[1,2]]}],"ops":["+","="],
 "caption":"Each size-1 axis is virtually repeated (stride 0); result[1][2] = 10 + 3."}
```

> [!KEY]
> Broadcast in the forward pass means **sum** in the backward pass: if `b` of shape (C,) was added to every row of an (N, C) tensor, `b.grad` is the upstream gradient summed over N. Autograd does this "un-broadcast" for you.

## Autograd

> [!DEF] Leaf tensor
> A tensor in the autograd graph that was created directly by the user (such as a parameter) rather than produced by an operation on other tracked tensors; only leaf tensors with `requires_grad=True` get their `.grad` filled by `backward()`.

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

> [!MATH] What `backward()` on a non-scalar would need
> For a vector output \( y \in \mathbb{R}^m \), the derivative is a Jacobian \( J \in \mathbb{R}^{m \times n} \), which autograd never builds. `y.backward(v)` computes the vector-Jacobian product \( v^\top J \) instead; `loss.backward()` is the special case \( v = 1 \) for a scalar. That is why calling `backward()` on a non-scalar raises "grad can be implicitly created only for scalar outputs".

## Linear regression with autograd

> [!DEF] Mean squared error (MSE)
> A loss for predicting numbers: the average over examples of the squared difference between prediction and target, so large errors are penalised much more than small ones.
> *Example:* predictions [2, 4] against targets [1, 4] give MSE \( ((2-1)^2 + 0^2)/2 = 0.5 \).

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

> [!TRY] Strides, broadcasting and a numeric gradient in NumPy
> NumPy shares the same memory model, so you can verify every claim of this lesson locally.
> ```python
> import numpy as np
> s = np.arange(6, dtype=np.int64).reshape(2, 3)
> print("strides (bytes):", s.strides, " transposed:", s.T.strides)   # (24, 8) vs (8, 24)
> print("shares memory:", np.shares_memory(s, s.T), " contiguous:", s.T.flags['C_CONTIGUOUS'])
> col, row = np.array([[0.], [10.], [20.]]), np.array([[1., 2., 3., 4.]])
> print((col + row).shape, (np.ones(64) - np.ones((64, 1))).shape)   # (3, 4) (64, 64)
> ex = np.broadcast_to(row, (3, 4)); print("broadcast stride:", ex.strides)  # 0 on the stretched axis
> # check the Try-it answer numerically: f = sum(a*b + a)
> a, b, eps = np.array([1., 2.]), np.array([3., 4.]), 1e-6
> f = lambda a, b: np.sum(a * b + a)
> ga = [(f(a + eps * e, b) - f(a - eps * e, b)) / (2 * eps) for e in np.eye(2)]
> gb = [(f(a, b + eps * e) - f(a, b - eps * e)) / (2 * eps) for e in np.eye(2)]
> print("a.grad", np.round(ga, 4), " b.grad", np.round(gb, 4))      # [4 5] and [1 2]
> ```
> NumPy strides are in bytes (8 per int64); PyTorch's `.stride()` counts elements. Same idea.

## Pitfalls

> [!PITFALL]
> - Forgetting gradients accumulate.
> - In-place modification of a tensor needed for backward (error: "one of the variables needed for gradient computation has been modified by an inplace operation").
> - `torch.from_numpy` gives float64; models expect float32. Call `.float()`.
> - Calling `.numpy()` on a CUDA tensor or a tensor that requires grad: use `t.detach().cpu().numpy()`.
> - Calling `.item()` or `print(tensor)` inside the hot loop on GPU: each forces a CPU-GPU synchronisation and can halve throughput.

> [!DEEP] Under the hood of a PyTorch op
> **The dispatcher.** Calling `torch.add(a, b)` goes through Python bindings into ATen (the C++ tensor library), where a dispatcher picks a kernel by dispatch keys: autograd (records a `grad_fn`), autocast (may change dtype), then the backend (CPU, CUDA, MPS). The same mechanism lets `torch.compile`, `vmap` and tensor subclasses intercept ops.
>
> **CUDA is asynchronous.** Python enqueues kernels on a CUDA stream and returns immediately; the GPU runs behind. Anything that needs a value on the CPU (`.item()`, `.cpu()`, `print`, Python `if` on a tensor, `nonzero()`) blocks until the queue drains. That is why naive timing with `time.time()` lies unless you call `torch.cuda.synchronize()`.
>
> **Caching allocator.** PyTorch keeps freed GPU blocks in a cache instead of returning them to the driver, so `nvidia-smi` shows "used" memory that is really reserved. `torch.cuda.memory_allocated()` vs `memory_reserved()` tells the truth; fragmentation can cause OOM even when total free memory looks sufficient (`PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` helps).
>
> **Type promotion.** `int64 + float32 → float32`, `float16 + float32 → float32`, but a Python float scalar does not upcast a float16 tensor. Unexpected promotion to float64 (from NumPy) silently doubles memory and slows GPUs dramatically.
>
> **Leaf vs non-leaf.** Only leaf tensors (created by you with `requires_grad=True`) get `.grad` populated; intermediates do not unless you call `t.retain_grad()`. Parameters inside `nn.Module` are leaves.

### Interview angle

Expect "what does `requires_grad` / `no_grad` / `detach` do?" and broadcasting puzzles like "what is the shape of `a - b` for (64,) and (64, 1)?" (64, 64). Also: "why does `.grad` accumulate?" (to support fan-out and gradient accumulation across micro-batches).

> [!INTERVIEW]
> A senior-level question: "your training loop is slow and GPU utilisation is 40%; what in the Python code could cause it?" Answer: hidden host-device syncs (`.item()` every step, printing tensors, `.cpu()` for metrics), data loading on the main process, and many tiny kernels; fixes are logging every N steps, `num_workers`/`pin_memory`, and `torch.compile` to fuse ops.

> [!REMEMBER]
> - Tensor = storage + shape + strides + dtype + device; views are free, `contiguous()` copies.
> - Broadcasting aligns from the right; size-1 dims stretch; in backward it becomes a sum.
> - `.grad` accumulates; use `no_grad` for eval/updates, `detach` to cut, `.item()` only for logging.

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
- Why `.item()` in the training loop can be slow :: It forces a CPU-GPU synchronisation, stalling the asynchronous CUDA queue.
- Backward of a broadcast :: The gradient is summed over the broadcast (stretched) dimensions.

# PyTorch 2: nn.Module, DataLoader and the training loop
<!-- mins: 15 | tags: pytorch, nn-module, dataloader, training-loop, mnist -->

> [!TLDR]
> Three abstractions carry every PyTorch project: `nn.Module` (registers parameters, toggles train/eval, saves via `state_dict`), `Dataset`/`DataLoader` (index → example, then shuffle, batch and load in parallel), and `torch.optim` (applies updates). The loop is always the same five steps: forward, loss, `zero_grad()`, `backward()`, `step()`, with `model.eval()` + `torch.no_grad()` for validation.

> [!DEF] nn.Module
> PyTorch's base class for every layer and model: a Python object that holds learnable parameters and sub-modules, defines the computation in its `forward` method, and provides shared services such as listing parameters, moving to a device, switching train/eval mode and saving weights.

> [!DEF] Dataset (PyTorch)
> An object that knows how many examples there are (`__len__`) and returns example number \( i \) on request (`__getitem__`), hiding where the data lives and how it is decoded.

> [!DEF] DataLoader
> A PyTorch utility that wraps a Dataset and turns it into an iterable stream of mini-batches: it shuffles indices, fetches examples (optionally in parallel worker processes), and stacks them into batch tensors.
> *Example:* `DataLoader(ds, batch_size=64, shuffle=True)` yields batches of shape (64, …).

> [!DEF] Training loop
> The repeated cycle that trains a model: take a mini-batch, run the forward pass, compute the loss, clear old gradients, backpropagate, and let the optimiser update the parameters; usually interleaved with periodic validation.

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

> [!DEF] Buffer (PyTorch)
> A tensor registered on an `nn.Module` that is part of the model's state, moves with it to a device and is saved in its weights file, but is not a learnable parameter and is never updated by the optimiser.
> *Example:* BatchNorm's running mean and variance.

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

```diagram
{"type":"flow","title":"From files to gradients","gap":[175,86],"nodes":[
 {"id":"ds","label":"Dataset","sub":"__getitem__(i)","kind":"store","col":0,"row":0},
 {"id":"w","label":"DataLoader workers","sub":"sampler → collate","col":1,"row":0},
 {"id":"b","label":"batch (x, y)","kind":"tensor","sub":"pinned CPU memory","col":2,"row":0},
 {"id":"m","label":"model(x)","sub":"nn.Module on GPU","col":2,"row":1,"hl":true},
 {"id":"l","label":"loss_fn(logits, y)","col":1,"row":1},
 {"id":"o","label":"optimizer.step()","sub":"after backward()","col":0,"row":1}],
 "edges":[{"from":"ds","to":"w","label":"indices"},{"from":"w","to":"b","label":"stack"},{"from":"b","to":"m","label":".to(device)"},
 {"from":"m","to":"l"},{"from":"l","to":"o","label":"backward","style":"dashed"},{"from":"o","to":"m","label":"update θ","style":"dashed"}],
 "caption":"Workers prepare the next batch on CPU while the GPU trains on the current one."}
```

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

```diagram
{"type":"cycle","title":"The training step (memorise it)","center":"one mini-batch","items":["1. forward: logits = model(x)","2. loss = loss_fn(logits, y)","3. optimizer.zero_grad()",{"label":"4. loss.backward()","hl":true},"5. optimizer.step()"]}
```

> [!ANALOGY]
> The loop is a cook tasting soup: take a spoonful (batch), taste (forward + loss), wipe the old notes off the board (zero_grad), work out what is off and by how much (backward), adjust the seasoning (step). Then the next spoonful.

> [!MATH] What `nn.CrossEntropyLoss` computes
> For logits \( z \in \mathbb{R}^{N \times C} \) and integer labels \( y \):
> $$ \mathcal{L} = \frac{1}{N}\sum_{n=1}^{N}\Big(-z_{n,y_n} + \log\sum_{c=1}^{C} e^{z_{n,c}}\Big) $$
> That is `log_softmax` followed by negative log-likelihood, computed with the log-sum-exp trick. Its gradient w.r.t. the logits is \( (p - \text{onehot}(y))/N \), which is why you never put a softmax in `forward`.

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

> [!DEF] State dict (state_dict)
> A Python dictionary mapping each parameter's and buffer's dotted name to its tensor; it is the standard way to save and restore a PyTorch model's weights independently of the code that defines the model.
> *Example:* `{"fc1.weight": tensor(256×784), "fc1.bias": tensor(256), ...}`.

> [!DEF] Checkpoint
> A file saved during or after training that captures enough state to restore the model, and usually to resume training exactly: model weights, optimiser state, learning-rate schedule position and step count.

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

> [!TRY] The same skeleton with NumPy only
> A `Dataset`, a tiny `DataLoader` generator and the five-step loop, training softmax regression on overlapping synthetic classes.
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> class Dataset:                                     # same protocol as torch.utils.data.Dataset
>     def __init__(self, X, y): self.X, self.y = X, y
>     def __len__(self): return len(self.X)
>     def __getitem__(self, i): return self.X[i], self.y[i]
> def loader(ds, batch_size, shuffle):               # a DataLoader in 6 lines
>     idx = rng.permutation(len(ds)) if shuffle else np.arange(len(ds))
>     for s in range(0, len(ds), batch_size):
>         items = [ds[i] for i in idx[s:s + batch_size]]
>         yield np.stack([x for x, _ in items]), np.array([y for _, y in items])   # default collate
> centers = rng.normal(0, 0.4, (3, 20))              # 3 overlapping classes in 20-D
> y = rng.integers(0, 3, 1200); X = centers[y] + rng.normal(size=(1200, 20))
> train, val = Dataset(X[:1000], y[:1000]), Dataset(X[1000:], y[1000:])
> W, b, lr = np.zeros((20, 3)), np.zeros(3), 0.1     # a linear "model": logits = xW + b
> for epoch in range(3):
>     for xb, yb in loader(train, 64, shuffle=True):
>         z = xb @ W + b                             # 1. forward  (B, 3)
>         z = z - z.max(1, keepdims=True); p = np.exp(z) / np.exp(z).sum(1, keepdims=True)
>         loss = -np.log(p[np.arange(len(yb)), yb]).mean()   # 2. loss
>         dz = p.copy(); dz[np.arange(len(yb)), yb] -= 1; dz /= len(yb)
>         gW, gb = xb.T @ dz, dz.sum(0)              # 3-4. fresh grads each step (= zero_grad + backward)
>         W -= lr * gW; b -= lr * gb                 # 5. step
>     xv, yv = next(loader(val, 1000, False))        # eval: no shuffling, no updates
>     print(f"epoch {epoch} last loss {loss:.3f} val acc {np.mean((xv @ W + b).argmax(1) == yv):.3f}")
> ```
> Expect validation accuracy around 0.8. Map each line to its PyTorch counterpart; then you can read any training script.

## Pitfalls

> [!PITFALL]
> - Using a Python list for layers (parameters not registered, never trained, not moved to GPU).
> - Forgetting `model.eval()` and `torch.no_grad()` in evaluation.
> - Adding softmax in `forward` and then using `CrossEntropyLoss`.
> - Labels as float or shape `(N, 1)`: `CrossEntropyLoss` wants int64 shape `(N,)`.
> - Creating the optimizer before `model.to(device)` is fine for most optimizers today, but the safest convention is to move the model first.
> - A NumPy `Generator` created in your Dataset's `__init__` is copied identically into every worker, so "random" augmentations repeat across workers unless you reseed it in `worker_init_fn`. (PyTorch reseeds its own RNG, Python's `random` and, since 1.9, the legacy `np.random` state per worker.)

> [!DEEP] How the abstractions actually work
> **Registration is `__setattr__`.** `nn.Module.__setattr__` intercepts `self.fc1 = nn.Linear(...)` and stores it in `self._modules`; `nn.Parameter` goes into `self._parameters`; `register_buffer` into `self._buffers`. `parameters()` is a recursive walk over these dicts, and `state_dict` keys are the dotted attribute paths (`layers.0.attn.q_proj.weight`), which is why renaming an attribute breaks checkpoint loading.
>
> **Hooks.** `register_forward_hook` and `register_full_backward_hook` let you read or modify activations and gradients without editing the model: the basis of feature extraction, activation statistics, and many interpretability tools. `__call__` runs them around `forward`, which is why you must call `model(x)`.
>
> **DataLoader internals.** A `Sampler` yields indices (random, sequential, `DistributedSampler`, weighted); a `BatchSampler` groups them; workers call `dataset[i]` and `collate_fn` stacks samples into tensors; a prefetch queue (`prefetch_factor`, default 2 per worker) keeps batches ready. `persistent_workers=True` avoids re-spawning workers each epoch. For variable-length data, a custom `collate_fn` pads sequences and returns masks. `IterableDataset` streams data (web-scale corpora) where random access is impossible.
>
> **Reproducibility.** Seed Python, NumPy and torch; set `torch.backends.cudnn.benchmark = False` and `torch.use_deterministic_algorithms(True)` for bitwise repeatability (slower). Atomic-add kernels on GPU are non-deterministic by default, so two identical runs can diverge slightly.
>
> **`torch.compile`.** Wrapping `model = torch.compile(model)` (PyTorch 2.0+) captures the forward graph with TorchDynamo, derives backward with AOTAutograd, and generates fused Triton kernels via Inductor: often 1.3–2× faster training with no code changes, at the price of compile time and graph breaks on dynamic Python.

### Interview angle

"Write a training loop in PyTorch" is common in ML-engineer screens. Narrate the five steps and mention `train()`/`eval()`, `no_grad()`, and device placement. A follow-up: "what does `model.eval()` change?" Only Dropout/BatchNorm-style behaviour; it does not disable gradients.

> [!INTERVIEW]
> Interviewers often plant one bug in a loop and ask you to find it. Scan in this order: missing `zero_grad`, `eval()`/`no_grad()` missing in validation, softmax before `CrossEntropyLoss`, wrong label dtype/shape, `loss` accumulated without `.item()` (memory leak), and `shuffle=True` on the validation loader (harmless but a smell) or `shuffle=False` on training (harmful).

> [!REMEMBER]
> - Five steps: forward, loss, `zero_grad`, `backward`, `step`; validate under `eval()` + `no_grad()`.
> - Register layers as attributes or in `nn.ModuleList`; buffers via `register_buffer`; save `state_dict`.
> - `Dataset` = `__len__` + `__getitem__`; `DataLoader` = sampler + workers + collate.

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
- Forward hook :: A callback registered on a module that sees (and can modify) its inputs/outputs on every forward call.
- `torch.compile` :: Captures the model graph (Dynamo), derives backward (AOTAutograd) and emits fused kernels (Inductor) for speed.

# Training on GPUs: devices, mixed precision and distributed training
<!-- mins: 15 | tags: pytorch, gpu, cuda, mixed-precision, distributed -->

> [!TLDR]
> GPUs are fast at big matmuls but short on memory and slow to feed from the CPU. Use one GPU well first: move the model once, keep batches flowing, train in bf16 mixed precision, and use gradient accumulation and activation checkpointing to fit. Then scale out: DDP replicates the model and all-reduces gradients; FSDP/ZeRO shards weights, gradients and optimizer state; tensor and pipeline parallelism split the model itself.

> [!DEF] Graphics processing unit (GPU)
> A processor with thousands of simple arithmetic cores and very fast on-board memory, originally built for graphics, that runs the same operation on many numbers at once; this makes it far faster than a CPU at the large matrix multiplications neural networks consist of.

> [!DEF] Mixed-precision training
> Training in which most heavy operations (matrix multiplies, convolutions) run in a 16-bit number format for speed and memory savings, while the master copy of the weights and numerically sensitive operations stay in 32-bit floating point.

> [!DEF] Gradient accumulation
> A technique for simulating a large batch on limited memory: run several smaller micro-batches forward and backward, letting their gradients add up, and only then take one optimiser step.
> *Example:* 4 micro-batches of 64 followed by one step behave like one batch of 256.

> [!DEF] Distributed data parallel (DDP)
> A multi-GPU training scheme in which every GPU holds a full copy of the model, processes a different slice of each batch, and averages its gradients with all the others before every update, so all copies stay identical.

## The problem

Training a modern model on a CPU would take years. GPUs run thousands of arithmetic operations in parallel and have very fast memory. But GPU memory is limited (16 to 80 GB per card) and moving data between CPU and GPU is slow. This lesson covers how to use one GPU well and how training scales across many.

## CUDA basics

> [!DEF] CUDA
> NVIDIA's programming platform for running general-purpose code on its GPUs, including the drivers, compiler and math libraries that frameworks like PyTorch call; a small GPU function launched through it is called a kernel.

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

> [!DEF] bfloat16 (bf16)
> A 16-bit floating-point format ("brain float", from Google) that keeps float32's 8 exponent bits, and so its huge range, but only 7 mantissa (precision) bits. Because of that range, tiny gradients rarely round to zero, so unlike fp16 it needs no loss-scaling trick.

GPUs compute much faster in 16-bit formats (tensor cores) and 16-bit tensors take half the memory.

| Format | Exponent bits | Mantissa bits | Max value | Notes |
|---|---|---|---|---|
| fp32 | 8 | 23 | ~3.4e38 | default |
| fp16 | 5 | 10 | 65,504 | small range: gradients can underflow to 0 or overflow |
| bf16 | 8 | 7 | ~3.4e38 | fp32's range, less precision; no loss scaling needed (A100, H100, TPUs) |

```diagram
{"type":"bars","title":"Largest representable value (log scale)","log":true,"items":[
 {"label":"fp32","value":3.4e38},
 {"label":"bf16","value":3.4e38,"hl":true,"note":"fp32 range"},
 {"label":"fp16","value":65504,"note":"5 exp bits"},
 {"label":"fp8 E5M2","value":57344},
 {"label":"fp8 E4M3","value":448,"note":"scaled"}],
 "caption":"Exponent bits set the range; mantissa bits set precision. bf16 trades precision for fp32's range, which is why it rarely needs loss scaling."}
```

> [!MATH] Range versus precision
> A normal float is \( (-1)^s \times 2^{e - \text{bias}} \times (1.m)_2 \). With \( E \) exponent bits the range spans about \( 2^{\pm 2^{E-1}} \); with \( M \) mantissa bits the relative rounding error (unit roundoff) is \( 2^{-(M+1)} \): about \( 6\times10^{-8} \) for fp32, \( 4.9\times10^{-4} \) for fp16, \( 3.9\times10^{-3} \) for bf16. So \( 1 + 0.001 \) survives in fp16 (it rounds to about 1.00098) but rounds to exactly 1 in bf16: that is why weight updates and long sums stay in fp32.

> [!ANALOGY]
> fp16 is a ruler with fine millimetre marks that is only 65 cm long; bf16 is a ruler as long as fp32's but marked only every centimetre. For gradients, which span many orders of magnitude, length matters more than fine marks.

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

> [!MATH] Why dividing by `accum_steps` makes it exact
> With \( K \) micro-batches of size \( b \) and per-micro-batch mean loss \( \bar{\ell}_k \), the full-batch mean is \( \frac{1}{Kb}\sum_{k}\sum_{i} \ell_{k,i} = \frac{1}{K}\sum_k \bar{\ell}_k \). Gradients are linear, so accumulating \( \nabla(\bar{\ell}_k / K) \) over \( k \) equals \( \nabla \) of the full-batch mean. (If micro-batches have unequal sizes or you average over tokens with padding, weight by counts instead.)

## Distributed training overview

When one GPU is too slow or too small:

**Data parallel (DDP).** Every GPU holds a full copy of the model and processes a different slice of each batch. After `backward()`, gradients are averaged across GPUs with an **all-reduce**, so every copy takes the identical step. Simplest and most common. Requires the model to fit on one GPU.

```diagram
{"type":"flow","title":"DDP: replicate the model, all-reduce the gradients","gap":[170,80],"nodes":[
 {"id":"s0","label":"data shard 0","kind":"tensor","col":0,"row":0},
 {"id":"s1","label":"data shard 1","kind":"tensor","col":2,"row":0},
 {"id":"g0","label":"GPU 0: fwd + bwd","sub":"full weights + Adam","col":0,"row":1},
 {"id":"g1","label":"GPU 1: fwd + bwd","sub":"full weights + Adam","col":2,"row":1},
 {"id":"ar","label":"all-reduce","sub":"mean of gradients","col":1,"row":2,"hl":true},
 {"id":"u0","label":"step (identical)","col":0,"row":3},
 {"id":"u1","label":"step (identical)","col":2,"row":3}],
 "edges":[{"from":"s0","to":"g0"},{"from":"s1","to":"g1"},{"from":"g0","to":"ar","label":"grads"},{"from":"g1","to":"ar","label":"grads"},
 {"from":"ar","to":"u0"},{"from":"ar","to":"u1"}],
 "caption":"Replicas stay in sync because they all apply the same averaged gradient. Memory per GPU is unchanged."}
```

> [!DEF] Fully sharded data parallel (FSDP)
> A memory-saving form of data-parallel training in which the weights, gradients and optimiser state are split (sharded) across GPUs, each GPU storing only its slice and briefly gathering a layer's full weights just when it computes that layer. DeepSpeed's ZeRO stage 3 is the same idea.

**Fully sharded data parallel (FSDP, or DeepSpeed ZeRO).** Like DDP, but parameters, gradients and optimizer states are **sharded** across GPUs. Each GPU gathers the full weights of a layer only while computing it, then frees them. Lets you train models far larger than one GPU's memory.

```diagram
{"type":"flow","title":"FSDP / ZeRO-3: shard everything, gather just in time","gap":[170,80],"nodes":[
 {"id":"h0","label":"GPU 0 owns shard 0","sub":"θ₀, grad₀, Adam₀","kind":"store","col":0,"row":0},
 {"id":"h1","label":"GPU 1 owns shard 1","sub":"θ₁, grad₁, Adam₁","kind":"store","col":2,"row":0},
 {"id":"ag","label":"all-gather","sub":"one layer's full weights","col":1,"row":1},
 {"id":"c0","label":"GPU 0: compute layer","sub":"then free gathered weights","col":0,"row":2},
 {"id":"c1","label":"GPU 1: compute layer","sub":"then free gathered weights","col":2,"row":2},
 {"id":"rs","label":"reduce-scatter","sub":"each GPU gets its grad shard","col":1,"row":3,"hl":true}],
 "edges":[{"from":"h0","to":"ag"},{"from":"h1","to":"ag"},{"from":"ag","to":"c0"},{"from":"ag","to":"c1"},
 {"from":"c0","to":"rs","label":"grads"},{"from":"c1","to":"rs","label":"grads"}],
 "caption":"Each GPU stores only 1/N of the state; communication rises about 1.5× versus DDP in exchange for N× less memory."}
```

**Tensor parallelism.** Split individual weight matrices across GPUs: each GPU computes part of each matmul (for example, half the columns). Needs very fast interconnect (NVLink) because GPUs communicate inside every layer.

**Pipeline parallelism.** Put different layers on different GPUs (layers 1-12 on GPU 0, 13-24 on GPU 1). Micro-batches flow through like an assembly line; idle time at the start and end is called the pipeline **bubble**.

```diagram
{"type":"timeline","title":"Pipeline (GPipe-style): 2 stages, 4 micro-batches","lanes":["GPU 0","GPU 1"],"unit":"t","max":15,"tick":1,"spans":[
 {"lane":"GPU 0","start":0,"end":1,"label":"F1"},{"lane":"GPU 0","start":1,"end":2,"label":"F2"},{"lane":"GPU 0","start":2,"end":3,"label":"F3"},{"lane":"GPU 0","start":3,"end":4,"label":"F4"},
 {"lane":"GPU 0","start":4,"end":7,"label":"bubble","kind":"bubble","hl":true},
 {"lane":"GPU 0","start":7,"end":9,"label":"B4"},{"lane":"GPU 0","start":9,"end":11,"label":"B3"},{"lane":"GPU 0","start":11,"end":13,"label":"B2"},{"lane":"GPU 0","start":13,"end":15,"label":"B1"},
 {"lane":"GPU 1","start":0,"end":1,"label":"idle","kind":"bubble"},
 {"lane":"GPU 1","start":1,"end":2,"label":"F1"},{"lane":"GPU 1","start":2,"end":3,"label":"F2"},{"lane":"GPU 1","start":3,"end":4,"label":"F3"},{"lane":"GPU 1","start":4,"end":5,"label":"F4"},
 {"lane":"GPU 1","start":5,"end":7,"label":"B4"},{"lane":"GPU 1","start":7,"end":9,"label":"B3"},{"lane":"GPU 1","start":9,"end":11,"label":"B2"},{"lane":"GPU 1","start":11,"end":13,"label":"B1"},
 {"lane":"GPU 1","start":13,"end":15,"label":"idle","kind":"bubble"}],
 "caption":"Backward (B) takes about twice as long as forward (F). More micro-batches shrink the bubble fraction; 1F1B schedules also cut activation memory."}
```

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

> [!TRY] See fp16 underflow, bf16 rounding and loss scaling in NumPy
> ```python
> import numpy as np
> def bf16(x):                                    # emulate bfloat16: keep the top 16 bits of float32 (round-to-nearest-even)
>     b = np.asarray(x, np.float32).view(np.uint32)
>     b = (b + 0x7FFF + ((b >> 16) & 1)) & 0xFFFF0000
>     return b.view(np.float32)
> with np.errstate(over="ignore"):
>     for v in [70000.0, 1e-8, 1.001]:
>         print(f"{v:>10}: fp16 -> {float(np.float16(v)):<12g} bf16 -> {float(bf16(v)):g}")
> print("fp16 eps:", np.finfo(np.float16).eps, " tiniest subnormal:", float(np.float16(2**-24)))
> # loss scaling: tiny per-element gradients vanish in fp16 unless scaled first
> rng = np.random.default_rng(0)
> g = rng.normal(0, 1e-8, 10000).astype(np.float32)          # true fp32 grads ~1e-8
> plain = g.astype(np.float16)
> scaled = (g * 65536).astype(np.float16).astype(np.float32) / 65536
> print("fraction zeroed, no scaling:", np.mean(plain == 0), " with scale 2^16:", np.mean(scaled == 0))
> print("rel. error with scaling:", np.abs(scaled - g).sum() / np.abs(g).sum())
> ```
> fp16 overflows at 70,000 and flushes 1e-8 to zero; bf16 keeps both but rounds 1.001 to 1. Scaling by \( 2^{16} \) rescues ~99.7% of gradients from underflow.

## Pitfalls

> [!PITFALL]
> - Model on GPU, data on CPU (device mismatch error).
> - Calling `.item()` or `.cpu()` on every step for logging: forces syncs.
> - Forgetting to divide the loss by `accum_steps`.
> - Using fp16 without `GradScaler`: gradients underflow and training silently stalls.
> - With DDP + gradient accumulation, every micro-batch's `backward()` triggers an all-reduce; wrap the non-final ones in `model.no_sync()` to communicate once per step.

> [!DEEP] The numbers distributed-training engineers carry around
> **ZeRO stages (Rajbhandari et al., 2020).** With \( \Psi \) parameters, mixed-precision Adam needs \( 2\Psi + 2\Psi + 12\Psi = 16\Psi \) bytes (bf16 weights, bf16 grads, fp32 master + m + v). Across \( N_d \) data-parallel GPUs: ZeRO-1 shards optimizer state (\( 4\Psi + 12\Psi/N_d \)), ZeRO-2 also gradients (\( 2\Psi + 14\Psi/N_d \)), ZeRO-3 (= FSDP full shard) everything (\( 16\Psi/N_d \)). A 7.5B model on 64 GPUs drops from 120 GB to under 2 GB of state per GPU.
>
> **All-reduce cost.** Ring all-reduce sends \( 2\frac{N-1}{N} \) times the gradient size per GPU, nearly independent of \( N \): bandwidth-optimal. DDP hides it by bucketing gradients (~25 MB) and launching all-reduce for a bucket as soon as its gradients are ready, overlapping communication with the rest of backward.
>
> **Pipeline bubble.** With \( p \) stages and \( m \) micro-batches, the idle fraction of GPipe is \( (p-1)/(m+p-1) \). The 1F1B schedule (PipeDream, Megatron-LM) keeps the same bubble but caps stored activations at \( p \) micro-batches; interleaved and zero-bubble schedules (Qi et al., 2024) shrink it further.
>
> **Tensor parallelism inside a block.** Megatron-LM (Shoeybi et al., 2019) splits the MLP's first matrix by columns and the second by rows, so each GPU computes its half independently and only one all-reduce per sublayer is needed. It needs NVLink-class bandwidth, so TP stays within a node (typically 8 GPUs).
>
> **MFU and the roofline.** Training a dense Transformer costs about \( 6\Psi \) FLOPs per token (2 forward, 4 backward). Model FLOPs Utilisation = achieved / peak; good large runs reach 40–55% on H100s. Low arithmetic intensity ops (elementwise, norms, softmax) are memory-bound, which is why kernel fusion (FlashAttention, `torch.compile`) matters as much as raw FLOPs.
>
> **FP8.** Hopper GPUs run fp8 matmuls at about 2× bf16 throughput. Recipes keep master weights in higher precision and use per-tensor or fine-grained (block-wise) scaling; DeepSeek-V3 (2024) was trained largely in fp8 with tile-wise scaling.

### Interview angle

"How would you train a model that does not fit on one GPU?" Walk through: mixed precision and activation checkpointing first, then FSDP/ZeRO sharding, then tensor/pipeline parallelism. Also "DDP vs FSDP?" and "why bf16 over fp16?" (same range as fp32, no loss scaling).

> [!INTERVIEW]
> Do the arithmetic out loud: "a 70B model at 16 bytes per parameter is 1.1 TB of training state, so even 8×80 GB is not enough without sharding; with ZeRO-3 across 64 GPUs it is about 17.5 GB each, plus activations, which I would control with checkpointing and sequence parallelism." Numbers win these questions.

> [!REMEMBER]
> - Mixed-precision Adam ≈ 16 bytes/param + activations; bf16 has fp32's range, fp16 needs a GradScaler.
> - Gradient accumulation: divide loss by K, step every K micro-batches.
> - DDP replicates + all-reduces grads; FSDP/ZeRO shards state (all-gather, reduce-scatter); TP splits matrices; PP splits layers (bubble).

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
- ZeRO stages :: 1 shards optimizer state, 2 adds gradients, 3 adds parameters (= FSDP full shard); memory per GPU ~16Ψ/N at stage 3.
- Pipeline bubble fraction (GPipe) :: (p − 1)/(m + p − 1) for p stages and m micro-batches.
- Training FLOPs per token (dense Transformer) :: About 6 × number of parameters (2 forward, 4 backward).

# Debugging neural network training
<!-- mins: 16 | tags: deep-learning, debugging, training, monitoring -->

> [!TLDR]
> Neural nets fail silently: buggy code still produces a loss curve that goes down a bit. Debug with a fixed ladder: check the loss at step 0 (about \( \ln C \)), overfit one tiny batch, verify data, labels and gradient flow, sweep the learning rate, then read the train/val curves. Each rung rules out one class of bug, so you stop guessing.

> [!DEF] Overfit-one-batch test
> A debugging check in which you train repeatedly on one tiny fixed batch (8 to 32 examples) with regularisation off; a correct model and training loop must drive the loss on it to nearly zero, so failure points to a code bug.

> [!DEF] Learning curve (training curve)
> A plot of loss or another metric against training steps or epochs, usually drawn for training and validation data together; its shape reveals problems such as overfitting, underfitting or a learning rate that is too high.

> [!DEF] Underfitting
> When a model performs poorly even on its own training data because it is too simple, trained too briefly, badly tuned or buggy, so it has not captured the real pattern.
> *Example:* training and validation loss both stay high and flat.

> [!DEF] Data leakage
> A flaw in which information from the evaluation data, or information unavailable at prediction time, sneaks into training, making validation results look better than real-world performance will be.
> *Example:* near-duplicate images that appear in both the training and validation sets.

## The problem

Neural network bugs rarely crash. A wrong shape broadcasts silently, a missing `zero_grad()` still produces a loss curve, a bad learning rate gives a model that is merely mediocre. Karpathy's essay "A Recipe for Training Neural Networks" puts it well: neural net training fails silently. You need a systematic process, not guesswork.

> [!ANALOGY]
> A doctor does not start with an MRI. Temperature and pulse first (cheap, rule out the obvious), then targeted tests. Loss-at-init and overfit-one-batch are the thermometer: seconds to run, and they split "my code is wrong" from "my model or data is wrong".

```diagram
{"type":"flow","title":"Debugging decision flow","gap":[200,84],"nodes":[
 {"id":"a","label":"Loss at step 0 ≈ ln C?","col":0,"row":0},
 {"id":"a2","label":"Fix init / input scale","sub":"logits too big, wrong output layer","kind":"note","col":1,"row":0},
 {"id":"b","label":"Overfits 16 examples?","col":0,"row":1,"hl":true},
 {"id":"b2","label":"Code bug","sub":"labels, loss, loop wiring, grads","kind":"note","col":1,"row":1},
 {"id":"c","label":"Train loss falls on full data?","col":0,"row":2},
 {"id":"c2","label":"LR sweep, normalisation, capacity","kind":"note","col":1,"row":2},
 {"id":"d","label":"Val follows train?","col":0,"row":3},
 {"id":"d2","label":"Overfitting or leakage","sub":"regularise, augment, check splits","kind":"note","col":1,"row":3},
 {"id":"e","label":"Now tune and scale","sub":"bigger model, longer, schedule","col":0,"row":4}],
 "edges":[{"from":"a","to":"b","label":"yes"},{"from":"a","to":"a2","label":"no","style":"dashed"},
 {"from":"b","to":"c","label":"yes"},{"from":"b","to":"b2","label":"no","style":"dashed"},
 {"from":"c","to":"d","label":"yes"},{"from":"c","to":"c2","label":"no","style":"dashed"},
 {"from":"d","to":"e","label":"yes"},{"from":"d","to":"d2","label":"no","style":"dashed"}],
 "caption":"Go top to bottom and never skip a rung: the overfit-one-batch test is the single most informative check."}
```

> [!KEY]
> Debugging is bisection. Each check is cheap and splits the space of possible causes roughly in half. Do them in order, cheapest first, and change one thing at a time.

## Step 0: check the loss at initialisation

Before training, compute the loss on one batch. You know what it should be.

For classification with \( C \) classes, a fresh network outputs roughly uniform probabilities \( 1/C \), so cross-entropy should be about

$$
L_0 = -\ln\frac{1}{C} = \ln C
$$

- 10 classes: \( \ln 10 \approx 2.303 \)
- 1000 classes: \( \ln 1000 \approx 6.91 \)

If you see 25.0 at step 0, the logits are too large (bad init, missing normalisation of inputs, wrong output scaling). Fix that first.

> [!MATH] How big are the logits if the loss at init is too high?
> Suppose the initial logits \( z_j \) are roughly independent \( \mathcal{N}(0, \sigma^2) \). Cross-entropy is \( L = \log\sum_j e^{z_j} - z_y \). For small \( \sigma \) and many classes, \( \log\sum_j e^{z_j} \approx \ln C + \log \mathbb{E}[e^{z}] = \ln C + \sigma^2/2 \), so
> $$
> \mathbb{E}[L_0] \approx \ln C + \tfrac{1}{2}\sigma^2 .
> $$
> For large \( \sigma \) the max logit dominates and \( L_0 \) grows linearly, about \( \sigma \) times the expected maximum of \( C \) standard normals (≈ 1.54 for \( C = 10 \)). So a loss of 25 on 10 classes means logits with a standard deviation around 15: confidently wrong before seeing any data. Scale the last layer's weights down (or zero them) and the loss drops to \( \ln C \).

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

> [!KEY] Overfit one batch is a unit test for the whole pipeline
> Any network with more parameters than training examples can memorise 16 examples. If yours cannot, something between the data and the optimizer step is broken. Once it passes, every later problem is about generalisation or hyperparameters, never plumbing.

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

> [!DEF] Log-sum-exp trick
> A numerical-stability technique for computing \( \log\sum_j e^{z_j} \): subtract the largest value \( m \) before exponentiating and add it back afterwards, so no exponential can overflow and the sum can never round to zero.

> [!MATH] Why `log(softmax(x))` overflows and `log_softmax` does not
> \( \log \operatorname{softmax}(z)_i = z_i - \log\sum_j e^{z_j} \). With \( z = (1000, 0) \), \( e^{1000} \) overflows to inf and you get NaN. The log-sum-exp trick subtracts the maximum \( m = \max_j z_j \) first:
> $$
> \log\sum_j e^{z_j} = m + \log\sum_j e^{z_j - m}
> $$
> Every exponent is now \( \le 0 \), so nothing overflows, and the largest term is exactly \( e^0 = 1 \), so the sum never underflows to 0 either. Fused losses (`F.cross_entropy`, `BCEWithLogitsLoss`) do this internally; hand-written `torch.log(torch.softmax(z, -1))` does not get the same protection when probabilities round to 0.

## Learning-rate range test (LR finder)

> [!DEF] Learning-rate range test (LR finder)
> A quick experiment for choosing a learning rate: train briefly while raising the learning rate exponentially every step, plot loss against learning rate, and pick a value from the steepest downward part, below where the loss starts to blow up.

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

```diagram
{"type":"plot","title":"What an LR range test looks like","x":[-7,0.3],"y":[0,4],"xlabel":"log10(learning rate)","ylabel":"loss","series":[
 {"label":"loss","fn":"2.3 - 1.6*sigmoid(2*(x+3.5)) + exp(2.2*(x+0.5))"}],
 "marks":[{"x":-1.8,"label":"min"},{"x":-2.8,"label":"pick ≈ 10× lower"}],
 "caption":"Flat (lr too small to matter), steep descent, then divergence. Choose from the steep part, about 10× below the minimum."}
```

## Reading training curves

```diagram
{"type":"plot","title":"Four curve shapes to recognise","x":[0,100],"y":[0,2.6],"xlabel":"steps","ylabel":"loss",
 "series":[{"label":"train","fn":"0.2 + 2*exp(-x/15)"},{"label":"val","fn":"0.6 + 1.6*exp(-x/12) + 0.006*x","style":"dashed"}],
 "note":"Overfitting: train keeps falling, val turns up. Stop or regularise near the val minimum.",
 "steps":[
  {"series":[{"label":"train","fn":"0.2 + 2*exp(-x/15)"},{"label":"val","fn":"0.6 + 1.6*exp(-x/12) + 0.006*x","style":"dashed"}],"marks":[{"x":37,"label":"best val"}],"note":"Overfitting: train keeps falling, val turns up. Stop or regularise near the val minimum."},
  {"series":[{"label":"train","fn":"1.1 + 0.9*exp(-x/25) + 0.35*sin(1.3*x)*cos(0.7*x)"}],"marks":[],"note":"LR too high or batch too small: noisy, spiky, stuck at a high level. Lower the lr, add warmup or clipping."},
  {"series":[{"label":"train","fn":"1.9 + 0.4*exp(-x/10)"},{"label":"val","fn":"2.0 + 0.4*exp(-x/10)","style":"dashed"}],"marks":[],"note":"Underfitting or a bug: both high and flat. Run the overfit-one-batch test, then add capacity or raise the lr."},
  {"series":[{"label":"train","fn":"x < 60 ? 0.9 + 1.3*exp(-x/12) : 0.45 + 0.45*exp(-(x-60)/4)"},{"label":"val","fn":"x < 60 ? 1.0 + 1.2*exp(-x/12) : 0.6 + 0.4*exp(-(x-60)/4)","style":"dashed"}],"marks":[{"x":60,"label":"lr ÷ 10"}],"note":"Healthy with a step schedule: plateau, then a sharp drop when the learning rate decays."}],
 "caption":"Press Next to see each pattern. Always plot train and val on the same axes."}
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

> [!DEF] Random seed
> The starting number for a pseudo-random number generator; fixing it makes every "random" choice (initial weights, shuffling, dropout masks) come out the same on each run, so results can be reproduced.

```python
import random, numpy as np, torch
def seed_everything(seed=0):
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
```

Full determinism on GPU also needs `torch.use_deterministic_algorithms(True)` and costs speed.

## Try it

> [!TRY] Plant bugs and learn their fingerprints
> Introduce bugs on purpose into the MNIST script and observe the symptoms: remove `zero_grad()`, set lr to 10, multiply inputs by 255, shuffle the labels with `y = y[torch.randperm(len(y))]`. The last one is educational: training loss still falls slowly (memorisation) while validation stays at 10%.
>
> Then check the loss-at-init formula yourself:
> ```python
> import torch, torch.nn.functional as F
> torch.manual_seed(0)
> y = torch.randint(0, 10, (4096,))                    # (N,) random labels
> for s in [0.01, 1.0, 15.0]:
>     z = s * torch.randn(4096, 10)                    # (N, C) logits with std s
>     print(s, F.cross_entropy(z, y).item())           # ~2.30, ~2.75, ~23
> ```

## Pitfalls

> [!PITFALL] Silent bugs that still produce a falling loss
> - `view` or `reshape` used where `permute` was needed: data from different examples gets mixed, yet the loss still falls a little.
> - Labels and inputs shuffled independently (two separate shuffles or a sorted label file).
> - Augmentation or dropout left on during validation, or val images normalised differently from train.
> - Optimizer created for an old model object, then the model is re-created: the new weights never move.
> - Logging `loss` (a tensor that holds the graph) in a list instead of `loss.item()`: memory grows every step until OOM.

> [!DEEP] What experienced practitioners check that beginners do not
> **Initialise the output layer well (Karpathy's recipe).** For regression, set the final bias to the target mean; for imbalanced classification with class priors \( p_k \), set the final bias to \( \log p_k \) so the loss at init equals the entropy of the label distribution instead of \( \ln C \). This removes the "hockey stick" at the start of the loss curve, where the network spends its first steps only learning the bias.
>
> **Use backprop to test batch independence.** Set `x.requires_grad_(True)`, compute `loss = model(x)[i].sum()` for one example \( i \), call `backward()` and check that `x.grad` is non-zero **only** for row \( i \). Any other non-zero row means something mixes examples: a wrong `view`, a reduction over the batch dimension, or BatchNorm in train mode (expected there, so test in `eval()`).
>
> **Update-to-weight ratio.** Log \( \lVert \Delta W \rVert / \lVert W \rVert \) per layer each step. Around \( 10^{-3} \) is a healthy rule of thumb for Adam-style training; \( 10^{-1} \) means the lr is far too high for that layer, \( 10^{-5} \) means it barely learns.
>
> **Gradient checking.** For a custom autograd function, compare against finite differences in float64: `torch.autograd.gradcheck(fn, inputs)` with `inputs` in `torch.double`. float32 finite differences are too noisy to trust.
>
> **Loss spikes in large runs.** LLM training logs often show sudden spikes. Known causes: attention logits growing until softmax saturates, Adam's second-moment estimate lagging behind a rare large gradient, and bad data batches. Mitigations used in published recipes: lower \( \beta_2 \) (0.95 instead of 0.999), gradient clipping at 1.0, QK-norm, an auxiliary "z-loss" that keeps \( \log\sum e^{z} \) near 0 (PaLM, 2022), and, as a last resort, rewinding to a checkpoint a few hundred steps earlier and skipping the offending batches (also PaLM).
>
> **Dead units and saturation.** Histogram activations per layer at init and after some training (TensorBoard `add_histogram`). Many exact zeros after ReLU means dead units; tanh/sigmoid outputs piled at ±1 or 0/1 means saturation and vanishing gradients.

### Interview angle

"Your loss is not decreasing; what do you do?" Answer with the process: check initial loss, overfit one batch, inspect data and labels, check gradients, sweep the learning rate, then look at curves. "Your loss went NaN" is the other classic: lr, log/div by zero, fp16 overflow, bad data, exploding gradients.

> [!INTERVIEW]
> Narrate the ladder with numbers: "With 100 classes I expect \( \ln 100 \approx 4.6 \) at step 0. I would overfit 32 examples to near-zero loss, then print per-layer gradient norms to find any `None` or zero, then run an LR range test." A procedure with expected values sounds like experience; a list of random tweaks does not.

> [!REMEMBER]
> - Loss at init should be about \( \ln C \); overfit one small batch before anything else.
> - NaN: lr, log/div of zero (use fused losses), fp16 overflow, bad data, exploding gradients; locate with anomaly detection.
> - Read train and val curves together: gap = overfitting, both high = underfitting or bug, spiky = lr too high.

### Check yourself
- What should the initial cross-entropy be for 10 balanced classes? :: About \( \ln 10 \approx 2.303 \).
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
- Final-layer bias init for imbalanced classes :: Set bias to log class priors so the initial loss equals the label entropy, avoiding the early "hockey stick".
- Batch-independence test :: Backprop from one example's output and check that only that example's input gets a non-zero gradient.

# Convolutional neural networks
<!-- mins: 20 | tags: deep-learning, cnn, convolution, resnet -->

> [!TLDR]
> A convolution slides one small learned filter over the whole image, reusing the same weights at every position. That bakes in two facts about images (locality and "a pattern means the same thing anywhere"), cutting parameters by orders of magnitude. Stack convs, downsample, grow the receptive field, add residual connections so depth trains, and you have the CNN family from LeNet to ResNet.

> [!DEF] Convolutional neural network (CNN)
> A neural network built mainly from convolution layers, which scan small learned filters across a grid-shaped input such as an image; usually interleaved with downsampling and finished with a small classifier head.
> *Example:* ResNet-50 for image classification.

> [!DEF] Convolution (convolution layer)
> A layer that slides each of several small weight grids (filters) across the input and, at every position, takes the dot product of the filter with the patch underneath; each filter produces one output grid called a feature map. The same weights are reused at every position.

> [!DEF] Kernel (filter)
> The small learned array of weights a convolution slides over its input, spanning a few pixels in height and width and all input channels; it responds strongly wherever the input locally matches its pattern.
> *Example:* a 3×3 kernel with a column of 1s, a column of 0s and a column of −1s detects vertical edges.

> [!DEF] Residual connection (skip connection)
> A shortcut that adds a block's input directly to the block's output, \( y = x + F(x) \), so the block only has to learn a correction to its input and gradients get a direct path back through the network.

## The problem

Feed a 224x224x3 image to a Linear layer with 1000 hidden units: that is \( 224 \cdot 224 \cdot 3 \cdot 1000 \approx 1.5 \times 10^8 \) (about 150 million) weights in one layer. It also ignores structure: a cat in the top-left corner and the same cat in the bottom-right look completely different to it, so it must learn "cat" separately for every position.

Images have two properties to exploit:

- **Locality**: nearby pixels are related; useful patterns (edges, textures) are small.
- **Translation equivariance**: a pattern means the same thing wherever it appears.

A convolution builds both in: a small filter of weights slides across the image, using the **same weights at every position**.

> [!ANALOGY]
> A convolution is a stencil you slide over a page. The stencil has one shape cut into it (say, a vertical edge); wherever the page underneath matches the cut-out, light shines through strongly. One stencil, every position, one "match map" out. A conv layer is a stack of 64 different stencils.

## Convolution by hand

Input 4x4, kernel 3x3 (a vertical-edge detector), stride 1, no padding.

```diagram
{"type":"matrix","title":"Sliding a 3×3 kernel over a 4×4 input","items":[
 {"label":"input X","values":[[1,2,0,1],[0,1,3,1],[2,1,0,0],[1,0,1,2]],"hl":[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]},
 {"label":"kernel K","values":[[1,0,-1],[1,0,-1],[1,0,-1]]},
 {"label":"output Y","values":[[0,null],[null,null]],"hl":[[0,0]]}],"ops":["⋆","="],
 "note":"Top-left patch: (1 + 0 − 0) + (0 + 0 − 3) + (2 + 0 − 0) = 0.",
 "steps":[
  {"items":[{"label":"input X","values":[[1,2,0,1],[0,1,3,1],[2,1,0,0],[1,0,1,2]],"hl":[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]},{"label":"kernel K","values":[[1,0,-1],[1,0,-1],[1,0,-1]]},{"label":"output Y","values":[[0,null],[null,null]],"hl":[[0,0]]}],"note":"Top-left patch: (1 + 0 − 0) + (0 + 0 − 3) + (2 + 0 − 0) = 0."},
  {"items":[{"label":"input X","values":[[1,2,0,1],[0,1,3,1],[2,1,0,0],[1,0,1,2]],"hl":[[0,1],[0,2],[0,3],[1,1],[1,2],[1,3],[2,1],[2,2],[2,3]]},{"label":"kernel K","values":[[1,0,-1],[1,0,-1],[1,0,-1]]},{"label":"output Y","values":[[0,2],[null,null]],"hl":[[0,1]]}],"note":"Slide right one column: (2 − 1) + (1 − 1) + (1 − 0) = 2."},
  {"items":[{"label":"input X","values":[[1,2,0,1],[0,1,3,1],[2,1,0,0],[1,0,1,2]],"hl":[[1,0],[1,1],[1,2],[2,0],[2,1],[2,2],[3,0],[3,1],[3,2]]},{"label":"kernel K","values":[[1,0,-1],[1,0,-1],[1,0,-1]]},{"label":"output Y","values":[[0,2],[-1,null]],"hl":[[1,0]]}],"note":"Down one row: (0 − 3) + (2 − 0) + (1 − 1) = −1."},
  {"items":[{"label":"input X","values":[[1,2,0,1],[0,1,3,1],[2,1,0,0],[1,0,1,2]],"hl":[[1,1],[1,2],[1,3],[2,1],[2,2],[2,3],[3,1],[3,2],[3,3]]},{"label":"kernel K","values":[[1,0,-1],[1,0,-1],[1,0,-1]]},{"label":"output Y","values":[[0,2],[-1,-1]],"hl":[[1,1]]}],"note":"Last position: (1 − 1) + (1 − 0) + (0 − 2) = −1. Same 9 weights used at all 4 positions."}],
 "caption":"Each output cell is the dot product of the kernel with the patch under it."}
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

> [!MATH] The operation in one line
> For one input channel and stride \( s \):
> $$
> Y[i,j] = b + \sum_{u=0}^{k-1}\sum_{v=0}^{k-1} K[u,v]\; X[s\,i+u,\; s\,j+v]
> $$
> \( X \) is the input, \( K \) the \( k \times k \) kernel, \( b \) a bias, \( (i, j) \) the output position. With \( C_{in} \) channels add a third sum over channels \( c \) and give the kernel a channel index, \( K[c,u,v] \). The same \( K \) appears for every \( (i, j) \): that is weight sharing.

> [!KEY]
> Shift the input by one pixel and the feature map shifts by one pixel (equivariance). The network does not need to relearn a pattern at each position, which is where the huge parameter saving comes from.

## Channels and filters

Real inputs have channels (RGB = 3). A filter spans **all** input channels: shape `(C_in, k, k)`. It produces one output channel (a **feature map**). A conv layer has `C_out` filters, so its weight shape is `(C_out, C_in, k, k)`.

Parameters:

$$
\text{params} = C_{out}\,(C_{in}\,k^2 + 1)
$$

For `nn.Conv2d(3, 64, 3)`: \( 64 \cdot (27 + 1) = 1{,}792 \). Compare with 150 million for the Linear layer.

## Stride, padding and the shape formula

> [!DEF] Stride (convolution)
> The number of pixels a convolution or pooling window moves between consecutive positions; a stride of 2 skips every other position and roughly halves the output's height and width. (Not to be confused with a tensor's memory stride.)

- **Padding** \( p \): add \( p \) rows/columns of zeros around the border so edges get processed and size can be preserved.
- **Stride** \( s \): move the kernel \( s \) pixels at a time; stride 2 halves the size.

$$
n_{out} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1
$$

Here \( n \) is the input height (or width) and \( k \) the kernel size. The padded input has \( n + 2p \) pixels; the kernel's left edge can sit at positions \( 0, s, 2s, \dots \) as long as it still fits, which is \( \lfloor (n + 2p - k)/s \rfloor + 1 \) positions.

Examples on `n = 32`:

| k | p | s | out |
|---|---|---|---|
| 3 | 0 | 1 | 30 |
| 3 | 1 | 1 | 32 ("same" padding) |
| 3 | 1 | 2 | 16 |
| 7 | 3 | 2 | 16 (ResNet stem) |

Our hand example: \( (4 + 0 - 3)/1 + 1 = 2 \).

## Pooling

> [!DEF] Max pooling
> A parameter-free downsampling layer that splits each feature map into small windows and keeps only the largest value in each window.
> *Example:* 2×2 max pooling with stride 2 turns a 28×28 map into 14×14.

**Max pooling** 2x2 with stride 2 takes the maximum of each 2x2 block, halving height and width. It has no parameters and gives a little translation invariance. Max-pooling our 2x2 output gives `2`.

**Global average pooling** averages each whole feature map to one number: `(N, C, H, W) -> (N, C)`. Modern CNNs use it before the final Linear layer instead of flattening.

## Receptive field

> [!DEF] Receptive field
> For one unit in a network, the region of the input that can influence its value; it grows as layers are stacked.
> *Example:* three stacked 3×3 stride-1 convolutions give each final unit a 7×7 receptive field.

The receptive field of a unit is the region of the input that can affect it. One 3x3 conv: 3x3. Two stacked: 5x5. Three: 7x7. In general \( n \) stacked 3x3 stride-1 convs see \( (2n + 1) \times (2n + 1) \). Pooling and stride make it grow much faster. Deep layers see the whole image, which is how they recognise whole objects.

```diagram
{"type":"array","title":"Receptive field of three stacked 3-wide convs (1-D view)","rows":[
 {"label":"layer 3","cells":["","","","","●","","","",""],"hl":[4],"indices":false},
 {"label":"layer 2","cells":["","","","","","","","",""],"indices":false},
 {"label":"layer 1","cells":["","","","","","","","",""],"indices":false},
 {"label":"input","cells":["","","","","","","","",""],"indices":false}],
 "note":"One unit in layer 3.",
 "steps":[
  {"rows":[{"label":"layer 3","cells":["","","","","●","","","",""],"hl":[4],"indices":false},{"label":"layer 2","cells":["","","","","","","","",""],"hl":[3,4,5],"indices":false},{"label":"layer 1","cells":["","","","","","","","",""],"indices":false},{"label":"input","cells":["","","","","","","","",""],"indices":false}],"note":"It reads 3 units of layer 2."},
  {"rows":[{"label":"layer 3","cells":["","","","","●","","","",""],"hl":[4],"indices":false},{"label":"layer 2","cells":["","","","","","","","",""],"hl":[3,4,5],"indices":false},{"label":"layer 1","cells":["","","","","","","","",""],"hl":[2,3,4,5,6],"indices":false},{"label":"input","cells":["","","","","","","","",""],"indices":false}],"note":"Those 3 together read 5 units of layer 1 (each step adds k − 1 = 2)."},
  {"rows":[{"label":"layer 3","cells":["","","","","●","","","",""],"hl":[4],"indices":false},{"label":"layer 2","cells":["","","","","","","","",""],"hl":[3,4,5],"indices":false},{"label":"layer 1","cells":["","","","","","","","",""],"hl":[2,3,4,5,6],"indices":false},{"label":"input","cells":["","","","","","","","",""],"ok":[1,2,3,4,5,6,7],"indices":false}],"note":"And 7 input pixels: 2·3 + 1. In 2-D that is a 7×7 window."}],
 "caption":"Each stride-1 layer widens the window by k − 1; strides multiply later growth."}
```

> [!MATH] Receptive field with strides
> For layers \( l = 1..L \) with kernel sizes \( k_l \) and strides \( s_l \), the receptive field of a unit in layer \( L \) is
> $$
> r_L = 1 + \sum_{l=1}^{L} (k_l - 1)\prod_{i=1}^{l-1} s_i
> $$
> Each layer adds \( k_l - 1 \) of its own input units, and one unit of that input spans \( \prod_{i<l} s_i \) pixels. Three 3x3 stride-1 convs: \( 1 + 2 + 2 + 2 = 7 \). ResNet's stem (7x7 stride 2, then 3x3 max pool stride 2): \( 1 + 6 + 2 \cdot 2 = 11 \) pixels after just two layers.

Two 3x3 convs cover the same 5x5 area as one 5x5 conv with fewer parameters (`2 * 9 = 18` vs `25` per channel pair) and an extra non-linearity. This was VGG's insight.

## Shape trace of a small CNN

```diagram
{"type":"flow","title":"SmallCNN shape trace","gap":[190,62],"nodes":[
 {"id":"t0","label":"(N, 1, 28, 28)","kind":"tensor","col":0,"row":0},
 {"id":"t1","label":"(N, 32, 28, 28)","kind":"tensor","col":0,"row":1},
 {"id":"t2","label":"(N, 32, 14, 14)","kind":"tensor","col":0,"row":2},
 {"id":"t3","label":"(N, 64, 14, 14)","kind":"tensor","col":0,"row":3},
 {"id":"t4","label":"(N, 64, 7, 7)","kind":"tensor","col":0,"row":4,"hl":true},
 {"id":"t5","label":"(N, 3136)","kind":"tensor","col":0,"row":5},
 {"id":"t6","label":"(N, 128)","kind":"tensor","col":0,"row":6},
 {"id":"t7","label":"(N, 10) logits","kind":"tensor","col":0,"row":7}],
 "edges":[{"from":"t0","to":"t1","label":"conv 3×3, 32, p=1 + ReLU"},{"from":"t1","to":"t2","label":"maxpool 2"},
 {"from":"t2","to":"t3","label":"conv 3×3, 64, p=1 + ReLU"},{"from":"t3","to":"t4","label":"maxpool 2"},
 {"from":"t4","to":"t5","label":"flatten 64·7·7"},{"from":"t5","to":"t6","label":"Linear + ReLU"},{"from":"t6","to":"t7","label":"Linear"}],
 "caption":"Padding 1 keeps H and W; each pool halves them; channels grow. Flatten size = C·H·W at the end of features."}
```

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

ResNet's fix: each block learns a residual \( F(x) \) and adds the input back:

```diagram
{"type":"flow","title":"Residual block: y = ReLU(F(x) + x)","gap":[170,80],"nodes":[
 {"id":"x","label":"x","sub":"(N, C, H, W)","kind":"tensor","col":0,"row":0},
 {"id":"c1","label":"conv 3×3 → BN → ReLU","col":1,"row":0},
 {"id":"c2","label":"conv 3×3 → BN","sub":"= F(x)","col":2,"row":0},
 {"id":"add","label":"+","kind":"op","col":2,"row":1,"hl":true},
 {"id":"r","label":"ReLU","col":2,"row":2},
 {"id":"y","label":"y","sub":"same shape as x","kind":"tensor","col":1,"row":2}],
 "edges":[{"from":"x","to":"c1"},{"from":"c1","to":"c2"},{"from":"c2","to":"add"},
 {"from":"x","to":"add","label":"identity shortcut","hl":true},
 {"from":"add","to":"r"},{"from":"r","to":"y"}],
 "caption":"The shortcut carries x untouched; the block only has to learn the change F(x). If shapes differ, the shortcut becomes a 1×1 conv."}
```

Why it works:

- If the best thing a block can do is nothing, it only needs \( F(x) = 0 \), which is easy (weights near zero). Learning an identity map through plain layers is hard.
- Gradients get a highway: \( y = x + F(x) \) gives \( \frac{\partial y}{\partial x} = I + \frac{\partial F}{\partial x} \), so the gradient reaching early layers always includes the direct term and does not vanish through depth.

> [!MATH] Why the highway survives many blocks
> In the pre-activation ResNet (He et al., 2016, "Identity Mappings in Deep Residual Networks") each block is exactly \( x_{l+1} = x_l + F_l(x_l) \). Unrolling from block \( l \) to block \( L \):
> $$
> x_L = x_l + \sum_{i=l}^{L-1} F_i(x_i) \quad\Rightarrow\quad \frac{\partial \mathcal{L}}{\partial x_l} = \frac{\partial \mathcal{L}}{\partial x_L}\left(I + \frac{\partial}{\partial x_l}\sum_{i=l}^{L-1} F_i(x_i)\right)
> $$
> The first term passes the gradient from the top straight to block \( l \), with no product of Jacobians. A plain network has only a product \( \prod_i \partial x_{i+1}/\partial x_i \), which shrinks or explodes exponentially with depth.

> [!ANALOGY]
> A plain deep net is a long game of telephone: each person must re-say the whole message. A ResNet hands everyone the original note and asks only for corrections in the margin.

When \( F \) changes the shape (stride 2 or more channels), the shortcut uses a 1x1 conv to match. Residual connections are now everywhere, including every transformer block.

## Try it

> [!TRY] Check the hand convolution with PyTorch
> ```python
> import torch, torch.nn.functional as F
> X = torch.tensor([[1., 2, 0, 1], [0, 1, 3, 1], [2, 1, 0, 0], [1, 0, 1, 2]]).view(1, 1, 4, 4)  # (N,C,H,W)
> K = torch.tensor([[1., 0, -1]] * 3).view(1, 1, 3, 3)    # (C_out, C_in, k, k)
> out = F.conv2d(X, K)                                      # stride 1, no padding
> print(out)                                                # [[[[0., 2.], [-1., -1.]]]]
> print(F.max_pool2d(out, 2))                               # [[[[2.]]]]
> print(F.conv2d(X, K, padding=1).shape)                    # (1, 1, 4, 4): "same" size
> # conv == matmul on unfolded patches (im2col):
> cols = F.unfold(X, kernel_size=3)                         # (1, 9, 4): 4 patches of 9 values
> print((K.view(1, 9) @ cols).view(1, 1, 2, 2))             # same [[0, 2], [-1, -1]]
> ```

## Pitfalls

> [!PITFALL]
> - Mixing up `(N, C, H, W)` with `(N, H, W, C)`.
> - Computing the flatten size wrong. Trick: pass a dummy tensor through `features` and print the shape, or use `nn.LazyLinear`.
> - Forgetting that a 1x1 convolution is a per-pixel Linear layer across channels (useful for changing channel count cheaply).
> - Believing CNNs are perfectly shift-invariant: strided convs and pooling alias, so a one-pixel shift can change the prediction (Zhang, 2019, "Making Convolutional Networks Shift-Invariant Again").

> [!DEEP] What CNN experts know
> **Conv is a matmul.** im2col unfolds every \( k \times k \times C_{in} \) patch into a column, so a conv becomes \( (C_{out}, C_{in}k^2) \times (C_{in}k^2, H_{out}W_{out}) \). cuDNN picks between im2col-GEMM, implicit GEMM, Winograd (fewer multiplies for 3x3) and FFT (large kernels) per layer; `torch.backends.cudnn.benchmark = True` lets it time them for fixed input sizes.
>
> **Cost.** A conv layer does \( 2\,H_{out}W_{out}\,C_{out}\,C_{in}\,k^2 \) FLOPs. `Conv2d(64, 64, 3)` on a 56x56 map is about 231 MFLOPs for one image, from only 37K parameters: convs are compute-heavy and parameter-light, the opposite of fully connected layers.
>
> **Depthwise-separable convs (MobileNet, Xception).** Split a conv into a depthwise \( k \times k \) conv per channel (`groups=C_in`) and a 1x1 pointwise conv. Cost ratio versus a full conv is \( \frac{1}{C_{out}} + \frac{1}{k^2} \), about 8–9× cheaper for 3x3. Grouped convs (ResNeXt) sit in between.
>
> **Dilated convs** insert gaps between kernel taps to grow the receptive field without downsampling (DeepLab for segmentation, WaveNet for audio).
>
> **Effective receptive field** (Luo et al., 2016). The theoretical receptive field is a square, but the influence of input pixels is roughly Gaussian and concentrated in the centre, and it occupies only a fraction of the theoretical area. One motivation for large kernels (ConvNeXt's 7x7, RepLKNet's 31x31) and for attention.
>
> **Inductive bias trade-off.** Locality and weight sharing are strong priors that help with small data. Vision Transformers drop most of them and win only with large data or heavy augmentation; modern CNNs (ConvNeXt, 2022) match ViTs when given the same training recipe.
>
> **Memory layout.** On tensor-core GPUs, `model.to(memory_format=torch.channels_last)` stores NHWC and often speeds up mixed-precision convs noticeably.

### Interview angle

Expect the output-size formula, parameter counting for a conv layer, "why convolutions over fully connected layers for images?" (locality, weight sharing, equivariance, far fewer parameters) and "why do residual connections help?" (easy identity, gradient highway, solves degradation).

> [!INTERVIEW]
> When asked to count, show the formula, then plug in: "`Conv2d(16, 32, 3)` has \( 32 \cdot (16 \cdot 9 + 1) = 4{,}640 \) parameters; on a 32x32 input with padding 1 the output is (N, 32, 32, 32)." Then add one expert remark: FLOPs scale with \( H \cdot W \) while parameters do not, which is why early high-resolution layers dominate compute.

> [!REMEMBER]
> - Output size \( \lfloor (n + 2p - k)/s \rfloor + 1 \); params \( C_{out}(C_{in}k^2 + 1) \); weight shape `(C_out, C_in, k, k)`.
> - Receptive field grows by \( k - 1 \) per stride-1 layer; strides multiply growth.
> - Residual \( y = x + F(x) \): identity is free and the gradient has a direct path, so depth trains.

### Check yourself
- Output size for n=32, k=5, p=2, s=1? And k=3, p=1, s=2? :: 32 and 16 (from \( \lfloor (n + 2p - k)/s \rfloor + 1 \)).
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
- Depthwise-separable conv :: Per-channel k×k conv (groups=C_in) then 1×1 pointwise; cost ≈ 1/C_out + 1/k² of a full conv.
- im2col :: Unfold patches into columns so a convolution becomes one big matrix multiply.

# Transfer learning and fine-tuning pretrained models
<!-- mins: 16 | tags: deep-learning, transfer-learning, fine-tuning, torchvision, timm -->

> [!TLDR]
> Do not train from scratch when someone has already trained a big model on millions of examples. Keep the pretrained **backbone**, swap in a new **head** for your classes, train the head first (feature extraction), then optionally unfreeze the top layers with a smaller learning rate (fine-tuning). Match the pretraining preprocessing exactly and watch out for BatchNorm statistics in "frozen" layers.

> [!DEF] Transfer learning
> Reusing a model, or part of one, that was trained on a large dataset for one task as the starting point for a different but related task, so the new task needs far less data and compute.
> *Example:* starting a skin-lesion classifier from a network trained on ImageNet photos.

> [!DEF] Pretrained model
> A model whose weights have already been trained, usually by someone else on a large general dataset, and are published so others can load them instead of starting from random values.

> [!DEF] Fine-tuning
> Continuing to train some or all of a pretrained model's weights on a new task's data, typically with a smaller learning rate so the useful knowledge it already has is adjusted rather than overwritten.

> [!DEF] Backbone and head
> The two parts of a model adapted by transfer learning: the backbone is the large pretrained feature extractor (most of the network), and the head is the small task-specific final layer(s) that map those features to the new outputs.
> *Example:* ResNet-18 minus its last layer is the backbone; a new `Linear(512, 5)` is the head.

## The problem

You need to classify 5 kinds of skin lesion and you have 2,000 labelled images. Training a ResNet from scratch on 2,000 images overfits badly. But a ResNet trained on ImageNet's 1.2 million images has already learned edges, textures, shapes and object parts. Those features are useful for almost any image task.

**Transfer learning**: start from a model pretrained on a large dataset and adapt it to your task. It is the default way to do deep learning in practice, for images, text (BERT, LLMs) and audio.

> [!ANALOGY]
> Hiring an experienced chef for your new restaurant: you do not teach them to hold a knife, you teach them your menu. Feature extraction is "follow my recipes with your existing skills"; fine-tuning is "adjust your habits a little for my kitchen", gently, so they do not forget how to cook.

## Why it works

Early layers of a CNN learn generic features (edges, colour blobs, textures). Later layers learn more task-specific ones (dog faces, wheels). The final Linear layer maps features to the original 1000 ImageNet classes.

So: keep the feature extractor (the **backbone**), replace the final layer (the **head**) with one for your classes, and train.

```diagram
{"type":"stack","title":"ResNet-18 for a 5-class task","layers":[
 {"label":"new head: Linear(512 → 5)","sub":"trainable","tag":"out","hl":true},
 {"label":"global average pool","sub":"no params"},
 {"label":"layer4: object parts, task-specific","sub":"frozen"},
 {"label":"layer3: shapes, motifs","sub":"frozen"},
 {"label":"layer2: textures","sub":"frozen"},
 {"label":"layer1 + stem: edges, colour blobs","sub":"frozen","tag":"in"}],
 "side":[{"label":"train","from":0,"to":0},{"label":"pretrained backbone","from":1,"to":5}],
 "note":"Phase 1, feature extraction: only the new head learns.",
 "steps":[
  {"note":"Phase 1, feature extraction: only the new head learns."},
  {"layers":[
   {"label":"new head: Linear(512 → 5)","sub":"lr 1e-3","tag":"out","hl":true},
   {"label":"global average pool","sub":"no params"},
   {"label":"layer4: object parts, task-specific","sub":"lr 1e-4","hl":true},
   {"label":"layer3: shapes, motifs","sub":"frozen"},
   {"label":"layer2: textures","sub":"frozen"},
   {"label":"layer1 + stem: edges, colour blobs","sub":"frozen","tag":"in"}],
   "side":[{"label":"train","from":0,"to":2},{"label":"frozen","from":3,"to":5}],
   "note":"Phase 2, fine-tuning: unfreeze the most task-specific stage with a 10× smaller lr."}],
 "caption":"General features at the bottom are reused as-is; specific features at the top are adapted first."}
```

> [!KEY]
> Unfreeze from the top down. The higher a layer, the more specific to the original task its features are, so it gains most from adapting and loses least by moving.

## Two strategies

> [!DEF] Feature extraction
> A transfer-learning strategy that freezes every pretrained weight and trains only the new head, treating the backbone as a fixed function that turns inputs into feature vectors.

**Feature extraction.** Freeze the whole backbone; train only the new head. Fast, needs little data, hard to overfit.

**Fine-tuning.** Start from pretrained weights and train some or all layers, typically with a **smaller learning rate** for the pretrained parts so you do not destroy what they learned. Better accuracy when you have more data or your images differ from ImageNet (X-rays, satellite images).

| Your data size | Similar to pretraining data | Different from it |
|---|---|---|
| Small | Feature extraction | Feature extraction, maybe unfreeze the last block |
| Large | Fine-tune top layers or all | Fine-tune everything |

A common recipe: train the head with the backbone frozen for a few epochs, then unfreeze and fine-tune everything at a learning rate about 10x lower.

```diagram
{"type":"timeline","title":"Two-phase recipe","width":420,"lanes":["head","layer4","layer1-3"],"unit":"epoch","max":8,"tick":1,"spans":[
 {"lane":"head","start":0,"end":3,"label":"lr 1e-3"},
 {"lane":"head","start":3,"end":8,"label":"lr 1e-3 → decay"},
 {"lane":"layer4","start":0,"end":3,"label":"frozen","kind":"idle"},
 {"lane":"layer4","start":3,"end":8,"label":"lr 1e-4","hl":true},
 {"lane":"layer1-3","start":0,"end":8,"label":"frozen (or lr 1e-5 with lots of data)","kind":"idle"}],
 "markers":[{"at":3,"label":"unfreeze"}],
 "caption":"Train the random head first so its large early gradients do not wreck the pretrained features, then unfreeze."}
```

> [!DEF] Linear probe
> A single linear layer trained on top of a frozen model's features, used either as the first phase of fine-tuning or as a cheap test of how much useful information those features contain.

> [!MATH] Why the head goes first and why fine-tuning uses a small lr
> A freshly initialised head produces random logits, so the gradient flowing back into the backbone at step 0 is essentially noise with a large norm. Training the head alone first is a **linear probe**: with frozen features \( \phi(x) \), fitting \( W\phi(x) + b \) with cross-entropy is a convex problem (logistic regression), so it converges reliably. Once the head is sensible, backbone gradients carry signal. A small lr keeps the weights near their pretrained values \( w_0 \); some recipes make this explicit with the L2-SP penalty \( \frac{\alpha}{2}\lVert w - w_0 \rVert^2 \) (Li et al., 2018), which decays towards the pretrained weights instead of towards zero.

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

> [!KEY] Preprocessing is part of the model
> The pretrained weights expect a specific input distribution: image size, resize/crop policy, channel order and the exact mean/std (ImageNet: mean (0.485, 0.456, 0.406), std (0.229, 0.224, 0.225)). Feed anything else and the first layer sees inputs it was never trained on.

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

> [!PITFALL]
> `model.train()` is called at the start of every epoch in most loops, and it flips the BatchNorm layers back to train mode. Put the "BN to eval" loop right after every `model.train()` call (or override `train()` in a wrapper module), not just once before training.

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

> [!TRY] Feature extraction vs fine-tuning vs scratch
> In Colab: download a small dataset (for example torchvision's `Flowers102` or any folder of images), run feature extraction with ResNet-18 for 3 epochs, then unfreeze `layer4` and fine-tune 3 more epochs. Compare against the same architecture trained from scratch (`weights=None`).
>
> Count what you are actually training at each phase:
> ```python
> import torch.nn as nn
> from torchvision.models import resnet18
> m = resnet18(weights=None)                         # structure only; weights do not matter for counting
> for p in m.parameters(): p.requires_grad = False
> m.fc = nn.Linear(512, 5)
> count = lambda: sum(p.numel() for p in m.parameters() if p.requires_grad)
> print("phase 1:", count())                         # 2,565
> for p in m.layer4.parameters(): p.requires_grad = True
> print("phase 2:", count())                         # 2,565 + 8,393,728
> ```

## Pitfalls

> [!DEF] Catastrophic forgetting
> The tendency of a neural network to lose previously learned abilities quickly when its weights are trained on new data, because the updates overwrite what the old knowledge relied on.

> [!PITFALL]
> - Forgetting to replace the head (model still outputs 1000 classes; the loss may even run if labels are below 1000).
> - Wrong preprocessing (different mean/std or image size than pretraining).
> - Fine-tuning everything with a large learning rate: "catastrophic forgetting" of pretrained features.
> - Passing all parameters to the optimizer while frozen: harmless in PyTorch (parameters whose `.grad` is `None` are skipped), but passing only trainable ones is clearer and makes later unfreezing explicit.
> - Unfreezing later but keeping the old optimizer: newly unfrozen parameters are not in its parameter list, so they never update. Rebuild the optimizer (or add a param group).

> [!DEEP] Fine-tuning research that changes practice
> **What transfers.** Yosinski et al. (2014, "How transferable are features in deep neural networks?") showed first-layer features are general and last-layer features specific, and that splitting a network in the middle hurts partly because neighbouring layers co-adapt. Kornblith et al. (2019) found that better ImageNet accuracy predicts better fine-tuning accuracy across many datasets, much less so for frozen features.
>
> **LP-FT.** Kumar et al. (2022) showed full fine-tuning with a random head can distort pretrained features and hurt out-of-distribution accuracy; linear-probe first, then fine-tune ("LP-FT") keeps the features intact and does better both in and out of distribution. The two-phase recipe above is this idea.
>
> **Layer-wise learning-rate decay (LLRD).** Give layer \( l \) of \( L \) the rate \( \eta_l = \eta\,\gamma^{L-l} \) with \( \gamma \approx 0.65\text{–}0.9 \): standard for fine-tuning BERT/ELECTRA and BEiT/ViT-style models. It is the continuous version of "unfreeze from the top".
>
> **Weight-space ensembling.** WiSE-FT (Wortsman et al., 2022) linearly interpolates the zero-shot and fine-tuned weights, \( \theta = (1-\alpha)\theta_0 + \alpha\theta_{ft} \), recovering robustness lost by fine-tuning at almost no cost. That interpolation works at all says fine-tuned weights stay in the same basin as the pretrained ones.
>
> **Small batches and BN.** With batch sizes of 2–8 (detection, segmentation), BatchNorm statistics are useless, so detection codebases use `FrozenBatchNorm2d` (fixed affine transform) or GroupNorm.
>
> **Modern backbones.** Self-supervised (DINOv2) and image-text (CLIP, SigLIP) backbones often give stronger frozen features than supervised ImageNet ones; a linear probe on them is a very strong baseline. Parameter-efficient fine-tuning (adapters, LoRA, BitFit) trains well under 1% of the weights; details in the GenAI track.

### Interview angle

"You have 1,000 labelled images; how would you build a classifier?" Answer: pretrained backbone, new head, augmentation, feature extraction first then fine-tune with lower lr, validate carefully. Follow-up: "Which layers would you unfreeze first and why?" The last ones, because they are most task-specific.

> [!INTERVIEW]
> Add the details that show practice: "I would match the backbone's preprocessing, keep frozen BatchNorm in eval mode, use discriminative learning rates (head 1e-3, top stage 1e-4), and compare against a linear probe and a from-scratch baseline so I know what pretraining bought me."

> [!REMEMBER]
> - New head, freeze backbone, train head; then unfreeze top-down with a ~10× smaller lr.
> - Preprocessing must match pretraining; frozen BatchNorm must be in eval mode.
> - Small or similar data: feature extraction. Large or different data: fine-tune more.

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
- LP-FT :: Linear-probe (train head on frozen features) first, then fine-tune; preserves pretrained features and OOD accuracy.
- Layer-wise lr decay :: Layer l gets lr·γ^(L−l), so lower layers move less during fine-tuning.

# Sequence models: RNNs, LSTMs and GRUs
<!-- mins: 18 | tags: deep-learning, rnn, lstm, gru, sequences -->

> [!TLDR]
> An RNN reads a sequence one step at a time, updating a hidden state with the same weights at every step. Training multiplies one Jacobian per step, so gradients vanish or explode over long spans. LSTMs and GRUs add gates and an additive memory path that lets gradients survive. Transformers replaced them because recurrence cannot be parallelised over time, but the recurrent idea is back in state-space models.

> [!DEF] Recurrent neural network (RNN)
> A neural network for sequences that reads one element at a time and, at each step, combines the new input with a running memory vector from the previous step using the same weights every time.
> *Example:* reading a sentence word by word to predict its sentiment.

> [!DEF] Hidden state
> The fixed-size vector an RNN carries from one time step to the next, serving as its running summary of everything it has read so far.

> [!DEF] Long short-term memory (LSTM)
> An RNN variant (Hochreiter and Schmidhuber, 1997) that adds a separate memory vector, the cell state, updated mainly by addition, plus three learned gates (sigmoid outputs between 0 and 1) that decide what to forget, what to write and what to expose. This lets information and gradients survive over long sequences.

> [!DEF] Gated recurrent unit (GRU)
> A simpler gated RNN (Cho et al., 2014) with no separate cell state and two gates: an update gate that blends the old hidden state with a new candidate, and a reset gate that controls how much of the past feeds into that candidate.

## The problem

Text, audio, time series and user event logs are **sequences** of variable length where order matters. An MLP takes a fixed-size input. You could pad every sentence to 100 words and flatten, but then the network learns "word at position 7" separately from "word at position 8", cannot handle length 101, and has no notion of order beyond position.

We want a model that reads one element at a time, carries a memory of what it has seen, and uses the **same weights at every step**: weight sharing across time, just as a CNN shares weights across space.

> [!ANALOGY]
> Reading a novel, you do not reread every previous page for each new sentence. You keep a running summary in your head and update it word by word. The hidden state is that summary; its fixed size is also why you forget minor details from chapter 1.

## The recurrent neural network (RNN)

At each step \( t \), combine the new input \( x_t \) with the previous **hidden state** \( h_{t-1} \):

$$
h_t = \tanh\!\left(W_{xh}\,x_t + W_{hh}\,h_{t-1} + b\right), \qquad y_t = W_{hy}\,h_t
$$

\( W_{xh} \) maps the input into the state space, \( W_{hh} \) mixes the previous state, \( b \) is a bias and \( y_t \) is an optional output at each step. \( h_0 \) is usually zeros. The hidden state is the network's running summary of the sequence so far.

Unrolled in time, an RNN is just a deep network with one layer per time step and **tied** weights:

```diagram
{"type":"flow","title":"An RNN unrolled over 3 steps","gap":[128,80],"nodes":[
 {"id":"h0","label":"h₀ = 0","kind":"tensor","col":0,"row":1},
 {"id":"x1","label":"x₁","kind":"tensor","col":1,"row":0},
 {"id":"x2","label":"x₂","kind":"tensor","col":2,"row":0},
 {"id":"x3","label":"x₃","kind":"tensor","col":3,"row":0},
 {"id":"c1","label":"RNN cell","sub":"W_xh, W_hh, b","col":1,"row":1},
 {"id":"c2","label":"RNN cell","sub":"same weights","col":2,"row":1,"hl":true},
 {"id":"c3","label":"RNN cell","sub":"same weights","col":3,"row":1},
 {"id":"y1","label":"y₁","kind":"tensor","col":1,"row":2},
 {"id":"y2","label":"y₂","kind":"tensor","col":2,"row":2},
 {"id":"y3","label":"y₃","kind":"tensor","col":3,"row":2}],
 "edges":[{"from":"h0","to":"c1"},{"from":"c1","to":"c2","label":"h₁"},{"from":"c2","to":"c3","label":"h₂"},
 {"from":"x1","to":"c1"},{"from":"x2","to":"c2"},{"from":"x3","to":"c3"},
 {"from":"c1","to":"y1"},{"from":"c2","to":"y2"},{"from":"c3","to":"y3"}],
 "caption":"One cell, copied across time. Backprop runs right to left through every copy, and the shared weights collect a gradient from each."}
```

## A scalar example by hand

Scalar RNN with \( w_x = 1 \), \( w_h = 0.5 \), \( b = 0 \), input sequence \( [1, 0, 0] \), \( h_0 = 0 \):

```text
h_1 = tanh(1*1 + 0.5*0)       = tanh(1.0)   = 0.762
h_2 = tanh(1*0 + 0.5*0.762)   = tanh(0.381) = 0.363
h_3 = tanh(1*0 + 0.5*0.363)   = tanh(0.182) = 0.180
```

The memory of the first input fades by roughly half every step. That foreshadows the main weakness.

## Backpropagation through time (BPTT)

> [!DEF] Backpropagation through time (BPTT)
> Backpropagation applied to an RNN unrolled over the time steps of a sequence: the network is treated as one deep network with a layer per step, and because those layers share weights, each weight's gradient is the sum of its contributions from every step.

To train, unroll the RNN over the sequence, compute the loss, and backprop through the unrolled graph. Because weights are shared, the gradient for \( W_{hh} \) is the **sum** of contributions from every time step (fan-out rule from the backprop lesson).

> [!MATH] The BPTT gradient
> Write \( \bar{\partial} h_t / \partial W_{hh} \) for the "local" derivative of step \( t \) holding \( h_{t-1} \) fixed. Then
> $$
> \frac{\partial \mathcal{L}}{\partial W_{hh}} = \sum_{t=1}^{T} \frac{\partial \mathcal{L}}{\partial h_t}\,\frac{\bar{\partial} h_t}{\partial W_{hh}}, \qquad \frac{\partial \mathcal{L}}{\partial h_t} = \frac{\partial \mathcal{L}_t}{\partial h_t} + \frac{\partial \mathcal{L}}{\partial h_{t+1}}\frac{\partial h_{t+1}}{\partial h_t}
> $$
> The second equation is the backward recursion: the gradient arriving at \( h_t \) is its own loss term plus whatever flows back from the future, multiplied by one Jacobian per step.

> [!DEF] Truncated BPTT
> A cheaper form of BPTT for long sequences that splits them into chunks and backpropagates only within each chunk, carrying the hidden state forward between chunks but cutting it from the gradient graph.

For long sequences, unrolling thousands of steps is expensive, so **truncated BPTT** backprops through only the last \( k \) steps (for example 64) while carrying the hidden state forward (detached) between chunks.

## Vanishing and exploding gradients through time

How does the loss at step \( T \) affect \( h_1 \)? Chain rule through every step:

$$
\frac{\partial h_T}{\partial h_1} = \prod_{t=2}^{T} \frac{\partial h_t}{\partial h_{t-1}}, \qquad \text{scalar case: } \frac{\partial h_t}{\partial h_{t-1}} = w_h \tanh'(z_t),\ \ \tanh' \le 1
$$

With \( w_h = 0.5 \), after 50 steps the factor is at most \( 0.5^{50} \approx 8.9 \times 10^{-16} \): gradients vanish and the RNN cannot learn dependencies far back in time. With large \( w_h \) (or in matrix form, largest singular value above 1) gradients can **explode** instead. Exploding is fixed with gradient clipping; vanishing needs an architectural fix.

```diagram
{"type":"plot","title":"Upper bound on the gradient after t steps","x":[0,50],"y":[0,2.8],"xlabel":"steps back in time t","ylabel":"|∂h_T/∂h_(T−t)|",
 "series":[{"label":"w_h = 0.5","fn":"0.5^x"},{"label":"w_h = 0.9","fn":"0.9^x"},{"label":"w_h = 1.02","fn":"1.02^x","style":"dashed"}],
 "marks":[{"y":1}],
 "caption":"A per-step factor just below 1 vanishes within tens of steps; just above 1 it grows without bound. Only exactly 1 is safe, which is what the LSTM's additive path approximates."}
```

> [!MATH] Matrix version (Pascanu, Mikolov and Bengio, 2013)
> \( \frac{\partial h_t}{\partial h_{t-1}} = \operatorname{diag}(\tanh'(z_t))\,W_{hh} \). If \( \gamma \ge |\tanh'| \) bounds the derivative and \( \sigma_{\max} \) is the largest singular value of \( W_{hh} \), then
> $$
> \left\lVert \frac{\partial h_T}{\partial h_1} \right\rVert \le \left(\gamma\,\sigma_{\max}\right)^{T-1}
> $$
> So \( \sigma_{\max} < 1/\gamma \) is sufficient for vanishing. Explosion needs \( \sigma_{\max} > 1/\gamma \) (necessary, not sufficient). Their fix for explosion was gradient-norm clipping, still used everywhere.

## LSTM: a protected memory lane

The Long Short-Term Memory (Hochreiter and Schmidhuber, 1997) adds a **cell state** \( c_t \) that is updated mostly by addition, controlled by **gates**. A gate is a sigmoid layer outputting values in (0, 1) that multiply elementwise: 0 = block, 1 = let through.

$$
\begin{aligned}
f_t &= \sigma(W_f\,[h_{t-1}, x_t] + b_f) && \text{forget gate: how much old memory to keep}\\
i_t &= \sigma(W_i\,[h_{t-1}, x_t] + b_i) && \text{input gate: how much new info to write}\\
g_t &= \tanh(W_g\,[h_{t-1}, x_t] + b_g) && \text{candidate new content}\\
o_t &= \sigma(W_o\,[h_{t-1}, x_t] + b_o) && \text{output gate: how much memory to expose}\\
c_t &= f_t \odot c_{t-1} + i_t \odot g_t && \text{update memory}\\
h_t &= o_t \odot \tanh(c_t) && \text{hidden state / output}
\end{aligned}
$$

\( [h_{t-1}, x_t] \) is the concatenation of the previous hidden state and the input, \( \sigma \) is the sigmoid and \( \odot \) is elementwise multiplication.

```diagram
{"type":"flow","title":"LSTM cell: the cell state is a conveyor belt","gap":[128,78],"nodes":[
 {"id":"cp","label":"c(t−1)","kind":"tensor","col":0,"row":0},
 {"id":"mf","label":"×","kind":"op","col":1,"row":0},
 {"id":"add","label":"+","kind":"op","col":2,"row":0,"hl":true},
 {"id":"ct","label":"c(t)","kind":"tensor","col":3,"row":0},
 {"id":"f","label":"f = σ(·)","col":1,"row":1},
 {"id":"mi","label":"×","kind":"op","col":2,"row":1},
 {"id":"tc","label":"tanh","col":3,"row":1},
 {"id":"hx","label":"[h(t−1), x(t)]","kind":"tensor","col":0,"row":2},
 {"id":"i","label":"i = σ(·)","col":1,"row":2},
 {"id":"g","label":"g = tanh(·)","col":2,"row":2},
 {"id":"mo","label":"×","kind":"op","col":3,"row":2},
 {"id":"o","label":"o = σ(·)","col":2,"row":3},
 {"id":"ht","label":"h(t)","kind":"tensor","col":3,"row":3}],
 "edges":[{"from":"cp","to":"mf","hl":true},{"from":"mf","to":"add","hl":true},{"from":"add","to":"ct","hl":true},
 {"from":"f","to":"mf"},{"from":"i","to":"mi"},{"from":"g","to":"mi"},{"from":"mi","to":"add"},
 {"from":"ct","to":"tc"},{"from":"tc","to":"mo"},{"from":"o","to":"mo"},{"from":"mo","to":"ht"},
 {"from":"hx","to":"f","style":"dashed"},{"from":"hx","to":"i","style":"dashed"},{"from":"hx","to":"g","style":"dashed","bend":-48},{"from":"hx","to":"o","style":"dashed","bend":20}],
 "caption":"The top row is the memory lane: one multiply by f and one add per step, no squashing. Gates (σ) decide what to forget, write and expose."}
```

Intuition: reading a story, the forget gate drops "the subject is singular" when a new subject appears; the input gate writes the new subject; the output gate decides what is relevant to the next word.

Why gradients survive: along the cell state, \( \partial c_t / \partial c_{t-1} = \operatorname{diag}(f_t) \) (plus indirect terms through the gates). If the forget gate stays near 1, gradients flow back many steps nearly unchanged: an additive "highway", the same idea as ResNet's skip connection. (Initialising the forget-gate bias to 1 is a common trick.)

> [!KEY]
> The vanilla RNN's memory is rewritten through a squashing nonlinearity and a matrix every step. The LSTM's memory is only scaled by a gate and added to. Additive updates are what let gradients (and information) travel far, in LSTMs, ResNets and Transformers alike.

## GRU: a simpler cousin

The Gated Recurrent Unit (Cho et al., 2014) merges cell and hidden state and uses two gates:

$$
\begin{aligned}
z_t &= \sigma(W_z\,[h_{t-1}, x_t]) && \text{update gate}\\
r_t &= \sigma(W_r\,[h_{t-1}, x_t]) && \text{reset gate}\\
n_t &= \tanh(W_n\,[r_t \odot h_{t-1}, x_t]) && \text{candidate}\\
h_t &= (1 - z_t) \odot h_{t-1} + z_t \odot n_t && \text{interpolate old and new}
\end{aligned}
$$

Fewer parameters (3 weight blocks vs LSTM's 4), often similar accuracy. (PyTorch's docs swap the roles of \( z \) and \( 1 - z \); same model.)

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

Watch for: `batch_first=True` makes input `(B, T, D)`; the default is `(T, B, D)`. Many bugs come from this. Parameters per LSTM layer: \( 4\,(H D_{in} + H^2 + 2H) \) in PyTorch (it keeps two bias vectors).

For variable-length batches, sequences are padded and either packed with `nn.utils.rnn.pack_padded_sequence` or the last **real** step is selected per example.

## Why transformers replaced RNNs

1. **No parallelism over time.** `h_t` needs `h_{t-1}`, so a 1,000-token sequence takes 1,000 sequential steps. GPUs want big parallel matmuls. A transformer processes all positions at once in training.
2. **Long paths.** Information from token 1 reaches token 1,000 through 999 steps of squeezing into a fixed-size state. In attention, any two positions connect directly (path length 1).
3. **Fixed-size memory bottleneck.** The whole past must fit into `h_t`.

> [!DEF] State-space model (SSM)
> A sequence model whose hidden state is updated by a linear recurrence (the new state is a learned scaling of the old state plus a transformation of the input), which can be computed in parallel across time during training and with constant memory per step at inference.
> *Example:* S4 and Mamba.

RNNs are not dead: they are cheap at inference (constant memory per step), and modern state-space models (Mamba) and linear-attention RNNs revisit the idea. But the mainstream since 2017 is attention.

## Try it

> [!TRY] Reproduce the hand trace, then watch the gradient vanish
> ```python
> import torch
> rnn = torch.nn.RNN(1, 1, batch_first=True, bias=False)
> with torch.no_grad():
>     rnn.weight_ih_l0.fill_(1.0); rnn.weight_hh_l0.fill_(0.5)   # w_x = 1, w_h = 0.5
> out, h = rnn(torch.tensor([[[1.], [0.], [0.]]]))               # (B=1, T=3, D=1)
> print(out.flatten())                                           # [0.7616, 0.3634, 0.1797]
>
> x = torch.zeros(1, 50, 1); x[0, 0, 0] = 1.0                   # (B=1, T=50, D=1)
> x.requires_grad_()
> out, _ = rnn(x)
> out[0, -1, 0].backward()                                       # loss = last output
> print(x.grad[0, -1, 0].item(), x.grad[0, 0, 0].item())         # ~1 vs ~1e-15
> ```
> The last input's gradient is about 1; the first input's is about \( 10^{-15} \). Swap in `torch.nn.LSTM(1, 1, batch_first=True)` and compare (the LSTM's untrained gradient is not automatically large, but it can learn to keep \( f_t \approx 1 \)).

## Pitfalls

> [!PITFALL]
> - Confusing `out` (all steps, top layer) with `h_n` (last step, all layers).
> - Forgetting `batch_first=True`, or using it on one module but not another.
> - Not detaching the hidden state between truncated-BPTT chunks: the graph grows forever and memory explodes.
> - Taking `out[:, -1]` on a right-padded batch: for short sequences that is a padding step, not the last real token. Use `h_n` with packed sequences or gather at `lengths - 1`.

> [!DEEP] Recurrence, then and now
> **History of the gates.** The 1997 LSTM had no forget gate; Gers, Schmidhuber and Cummins (2000) added it, and it turned out to be the most important gate. Jozefowicz, Zaremba and Sutskever (2015) searched over 10,000 recurrent architectures and found none that reliably beat an LSTM with forget-gate bias initialised to 1, which on its own closed most of the gap to the GRU.
>
> **Bidirectional and stacked RNNs.** A bidirectional RNN runs one RNN forward and one backward and concatenates their states, so every position sees both past and future (fine for tagging and encoders, impossible for generation). Stacking layers (`num_layers=2..4`) with dropout between them was the 2015–2017 recipe for translation (GNMT used 8 layers with residual connections).
>
> **Why recurrence is slow, and how to fix it.** Nonlinear recurrences \( h_t = f(h_{t-1}, x_t) \) must run sequentially. But a **linear** recurrence \( h_t = a_t \odot h_{t-1} + b_t \) is associative: \( (a_2, b_2) \circ (a_1, b_1) = (a_2 a_1,\ a_2 b_1 + b_2) \), so a parallel prefix scan computes all \( h_t \) in \( O(\log T) \) depth. That is the trick behind S4, the LRU (Orvieto et al., 2023), Mamba (Gu and Dao, 2023, whose \( a_t, b_t \) depend on the input: "selective"), and minimal GRUs whose gates depend only on \( x_t \) (Feng et al., 2024, "Were RNNs All We Needed?").
>
> **Inference trade-off.** A Transformer's KV cache grows linearly with context; an RNN or SSM carries a fixed-size state, so per-token cost and memory are constant. That is why hybrid models (Jamba, some Mamba-Transformer mixes) interleave a few attention layers with many recurrent ones.
>
> **Orthogonal and unitary RNNs.** Keeping \( W_{hh} \) orthogonal pins all singular values at 1 and prevents both vanishing and exploding through the linear part; IRNN (Le et al., 2015) simply initialised \( W_{hh} = I \) with ReLU. These work on toy long-memory tasks but gating won in practice.

### Interview angle

"Why do vanilla RNNs struggle with long sequences and how does LSTM help?" Repeated multiplication by the recurrent Jacobian shrinks gradients; the LSTM's additive cell update with a forget gate gives a gradient path controlled by \( f_t \). Then: "Why did transformers replace them?" Parallelism over sequence positions and direct long-range connections.

> [!INTERVIEW]
> Draw the cell-state line and say: "the vanilla RNN multiplies by \( \operatorname{diag}(\tanh')W_{hh} \) every step, so the gradient is a product of \( T \) matrices; the LSTM's cell path multiplies only by \( f_t \), which the model can hold near 1." Then mention that Mamba-style models bring recurrence back with linear, parallel-scannable updates.

> [!REMEMBER]
> - RNN: \( h_t = \tanh(W_{xh}x_t + W_{hh}h_{t-1} + b) \), same weights every step; BPTT sums gradients over time.
> - Gradients through time are a product of Jacobians: vanish or explode. Clip for exploding; gate for vanishing.
> - LSTM: \( c_t = f_t \odot c_{t-1} + i_t \odot g_t \), an additive memory path. Transformers won on parallelism and path length.

### Check yourself
- Write the vanilla RNN update. :: \( h_t = \tanh(W_{xh}x_t + W_{hh}h_{t-1} + b) \).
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
- Linear recurrence trick (S4, Mamba) :: h_t = a_t ⊙ h_{t−1} + b_t is associative, so a parallel scan computes all steps in O(log T) depth.
- Forget-gate bias init :: Set to 1 so the LSTM starts by remembering; gradients flow along the cell state from the start.

# Embeddings: dense vectors for discrete things
<!-- mins: 16 | tags: deep-learning, embeddings, word2vec, nn-embedding -->

> [!TLDR]
> An embedding gives every discrete symbol (word, token, user, product) a learned dense vector, stored as one row of a \( (V, d) \) table. Looking up a row is the same as multiplying a one-hot vector by the table. Training pushes symbols used in similar contexts towards similar vectors, so cosine similarity in embedding space becomes "semantic similarity": the engine of word2vec, recommenders, semantic search and every LLM's first layer.

> [!DEF] Embedding
> A learned dense vector of real numbers (typically tens to a few thousand of them) that represents a discrete item such as a word, token, user or product, positioned so that items used in similar ways end up with similar vectors.
> *Example:* "cat" and "dog" get nearby 300-number vectors; "car" gets a distant one.

> [!DEF] Embedding table (embedding layer)
> A learnable matrix with one row per item in the vocabulary; feeding in an item's integer id returns its row. It is equivalent to a bias-free linear layer applied to a one-hot vector.
> *Example:* `nn.Embedding(50000, 768)` holds 50,000 vectors of length 768.

> [!DEF] One-hot encoding
> Representing item \( k \) out of \( V \) possibilities as a length-\( V \) vector that is all zeros except for a single 1 at position \( k \); every pair of different items is equally far apart.
> *Example:* with vocabulary [the, cat, dog, sat], "cat" is [0, 1, 0, 0].

> [!DEF] Cosine similarity
> A measure of how closely two vectors point in the same direction: their dot product divided by the product of their lengths. It ranges from −1 (opposite) through 0 (unrelated) to 1 (same direction) and ignores vector length.
> *Example:* [1, 2, 0] and [2, 4, 1] have cosine similarity about 0.976.

## The problem

Neural networks do arithmetic on vectors. Words, product IDs, user IDs and tokens are discrete symbols. How do you feed "cat" into a matrix multiply?

> [!ANALOGY]
> One-hot is a phone book: every person gets their own page, and page numbers say nothing about who is similar. An embedding is a map: every person gets coordinates, and neighbours on the map have something in common. Training draws the map.

## One-hot encoding and its limits

With a vocabulary of \( V \) words, represent word \( k \) as a length-\( V \) vector with a 1 at position \( k \):

```text
vocab: [the, cat, dog, sat]
cat -> [0, 1, 0, 0]
dog -> [0, 0, 1, 0]
```

Problems:

- Huge and sparse: \( V = 50{,}000 \) means 50,000-dimensional inputs.
- Every pair of words is equally different: the dot product of any two distinct one-hots is 0. "cat" is as far from "dog" as from "carburettor". Nothing learned about cats transfers to dogs.

## Dense embeddings

Instead, give each symbol a learned dense vector of, say, 300 numbers. Similar things end up with similar vectors because the training objective rewards it.

```text
cat -> [ 0.21, -0.40, 0.77, ...]   (300 numbers)
dog -> [ 0.19, -0.35, 0.80, ...]   close to cat
car -> [-0.62,  0.11, 0.05, ...]   far away
```

```diagram
{"type":"plot","title":"A trained embedding space (2-D projection, illustrative)","x":[-3,3],"y":[-3,3],"xlabel":"dim 1","ylabel":"dim 2","series":[
 {"label":"animals","kind":"scatter","points":[[1.6,1.9],[1.9,1.5],[1.2,1.4],[2.2,2.1]]},
 {"label":"vehicles","kind":"scatter","points":[[-1.8,-1.2],[-2.2,-1.6],[-1.5,-1.9]]},
 {"label":"food","kind":"scatter","points":[[1.5,-2.0],[2.1,-1.6]]}],
 "marks":[{"at":[1.6,1.9],"label":"cat"},{"at":[1.9,1.5],"label":"dog"},{"at":[1.2,1.4],"label":"kitten"},{"at":[2.2,2.1],"label":"puppy"},
 {"at":[-1.8,-1.2],"label":"car"},{"at":[-2.2,-1.6],"label":"truck"},{"at":[-1.5,-1.9],"label":"bus"},
 {"at":[1.5,-2.0],"label":"bread"},{"at":[2.1,-1.6],"label":"rice"}],
 "caption":"Nobody tells the model these groups exist. Words used in similar contexts land near each other because that lowers the training loss."}
```

An **embedding table** is a matrix \( E \) of shape \( (V, d) \). Row \( k \) is the vector for symbol \( k \). Looking up a word is just indexing a row.

## The lookup is a matrix multiply

Multiplying a one-hot row vector by \( E \) selects one row:

$$
\operatorname{onehot}(\text{cat})\,E = [0, 1, 0, 0]\,E = E_{1,:}
$$

```diagram
{"type":"matrix","title":"one-hot × table = row lookup","items":[
 {"label":"one-hot","values":[[0,1,0,0]],"hl":[[0,1]]},
 {"label":"E (4×3)","values":[[0.5,-0.1,0.3],[0.2,-0.4,0.8],[0.2,-0.3,0.8],[-0.6,0.1,0.0]],"hl":[[1,0],[1,1],[1,2]]},
 {"label":"vector","values":[[0.2,-0.4,0.8]],"hl":[[0,0],[0,1],[0,2]]}],"ops":["×","="],
 "caption":"Rows of E are the, cat, dog, sat. Every zero in the one-hot wipes out a row; the single 1 copies row 'cat' through. Indexing computes the same thing without the wasted multiplies."}
```

So an embedding layer is mathematically a Linear layer (no bias) applied to one-hot inputs, implemented efficiently as indexing. During backprop, only the rows that were looked up receive gradient.

> [!KEY]
> An embedding table is just a weight matrix you index into. Everything you know about Linear layers (gradients, weight decay, initialisation) applies; the only special part is that each step updates only the rows that appeared in the batch.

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

`padding_idx=0` makes row 0 a fixed zero vector that gets no gradient, for padded positions. Embedding tables are often a large share of a language model's parameters: \( 50{,}000 \times 768 = 38.4\text{M} \) parameters in a GPT-2-small-sized vocabulary table.

## word2vec intuition (Mikolov et al., 2013)

> [!DEF] word2vec
> A 2013 family of shallow neural methods (Mikolov et al.) that learns word embeddings from raw text by training each word's vector to predict the words that appear near it; its main variant is skip-gram with negative sampling.

Idea from linguistics: "you shall know a word by the company it keeps". Words in similar contexts have similar meanings.

**Skip-gram**: given a centre word, predict the words around it within a window. For "the cat sat on the mat" with window 2 and centre "sat", the training pairs are:

```text
(sat, the), (sat, cat), (sat, on), (sat, the)
```

Each word gets a vector. The model scores a pair by the dot product of the centre word's vector and the context word's vector, pushed through a sigmoid.

> [!DEF] Negative sampling
> A training shortcut that replaces an expensive softmax over a whole vocabulary with a few yes/no decisions: score the real (word, context) pair as "real" and a handful of randomly drawn words paired with the same word as "fake".

Computing a softmax over a 50,000-word vocabulary for every pair is expensive, so **negative sampling** turns it into binary classification: real pairs should score high (label 1), and \( k \) random "noise" words paired with the centre should score low (label 0).

> [!MATH] The skip-gram negative-sampling (SGNS) loss
> Each word has two vectors: \( v_w \) when it is the centre and \( u_w \) when it is context. For a real pair (centre \( c \), context \( o \)) and \( k \) negatives \( n_1..n_k \) drawn from the noise distribution \( P_n \):
> $$
> \mathcal{L} = -\log\sigma(u_o^\top v_c) - \sum_{i=1}^{k}\log\sigma(-u_{n_i}^\top v_c)
> $$
> The first term pulls \( v_c \) towards its real context; the second pushes it away from random words. word2vec samples negatives from the unigram distribution raised to the 3/4 power, \( P_n(w) \propto f(w)^{3/4} \), which boosts rare words relative to "the". Typical \( k \): 5–20 for small corpora, 2–5 for large ones.

The result: words that appear in similar contexts get pushed towards similar vectors. Famous side effect: vector arithmetic captures relations, `vec(king) - vec(man) + vec(woman)` is closest to `vec(queen)` (approximately, and less cleanly than often claimed).

```diagram
{"type":"plot","title":"Relations as directions (illustrative)","x":[0,4],"y":[0,4],"xlabel":"dim 1","ylabel":"dim 2","series":[
 {"label":"man → woman","kind":"line","points":[[0.6,0.8],[1.6,1.9]]},
 {"label":"king → queen","kind":"line","points":[[2.2,1.4],[3.2,2.5]]},
 {"label":"royalty offset","kind":"line","points":[[0.6,0.8],[2.2,1.4]],"style":"dashed"}],
 "marks":[{"at":[0.6,0.8],"label":"man"},{"at":[1.6,1.9],"label":"woman"},{"at":[2.2,1.4],"label":"king"},{"at":[3.2,2.5],"label":"queen"}],
 "caption":"If the 'gender' offset is roughly the same vector everywhere, king − man + woman lands near queen. Real embeddings satisfy this only approximately."}
```

## Similarity in embedding space

**Cosine similarity** compares directions and ignores length:

$$
\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert\,\lVert b \rVert} \in [-1, 1]
$$

\( a \cdot b \) is the dot product and \( \lVert a \rVert \) the Euclidean length. Example: \( a = [1, 2, 0] \), \( b = [2, 4, 1] \), \( c = [-1, 0, 2] \).

$$
\begin{aligned}
a \cdot b &= 2 + 8 + 0 = 10, \quad \lVert a \rVert = \sqrt{5} = 2.236, \quad \lVert b \rVert = \sqrt{21} = 4.583\\
\cos(a, b) &= 10 / 10.247 = 0.976 \quad \text{(nearly the same direction)}\\
a \cdot c &= -1 + 0 + 0 = -1, \quad \lVert c \rVert = \sqrt{5} = 2.236\\
\cos(a, c) &= -1 / 5 = -0.2 \quad \text{(unrelated / slightly opposite)}
\end{aligned}
$$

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

> [!DEF] Contextual embedding
> A vector for one occurrence of a token that depends on the surrounding text, so the same word gets different vectors in different sentences; produced by models such as BERT and GPT, unlike static embeddings such as word2vec's one-vector-per-word.
> *Example:* "bank" in "river bank" and in "bank account" get different vectors.

- **Categorical features** in tabular models: one embedding per user ID, store ID, product category.
- **Recommenders**: two-tower models learn user and item embeddings; score = dot product.
- **Positions**: transformers add a learned or computed embedding for each position.
- **Contextual embeddings**: word2vec gives "bank" one vector. BERT/GPT produce a different vector for "bank" in "river bank" and "bank account" because each token's representation depends on its context. That is the job of attention, next lesson and the GenAI track.

## Try it

> [!TRY] Train tiny word2vec embeddings
> Build skip-gram pairs from a few sentences, make two `nn.Embedding` tables (centre and context), score pairs with a dot product, train against random negatives, then print each word's nearest neighbour by cosine similarity.
> ```python
> import torch, torch.nn as nn, torch.nn.functional as F
> torch.manual_seed(0)
> corpus = ["the cat eats food", "the dog eats food", "a cat sleeps at home", "a dog sleeps at home",
>           "the car needs fuel", "the truck needs fuel", "a car drives on roads", "a truck drives on roads"]
> words = sorted({w for s in corpus for w in s.split()}); idx = {w: i for i, w in enumerate(words)}
> pairs = [(idx[s[i]], idx[s[j]]) for s in (line.split() for line in corpus)
>          for i in range(len(s)) for j in range(max(0, i - 2), min(len(s), i + 3)) if i != j]
> c, o = torch.tensor(pairs).T                          # (P,) centre ids, (P,) context ids
> V, d, k = len(words), 8, 3
> centre, ctx = nn.Embedding(V, d), nn.Embedding(V, d)  # two tables, as in word2vec
> opt = torch.optim.Adam([*centre.parameters(), *ctx.parameters()], lr=0.05)
> for step in range(500):
>     neg = torch.randint(0, V, (len(c), k))            # (P, k) random negatives
>     vc = centre(c)                                    # (P, d)
>     pos = (vc * ctx(o)).sum(-1)                       # (P,) scores of real pairs
>     negs = (ctx(neg) @ vc.unsqueeze(-1)).squeeze(-1)  # (P, k, d) @ (P, d, 1) -> (P, k)
>     loss = -(F.logsigmoid(pos).mean() + F.logsigmoid(-negs).sum(-1).mean())
>     opt.zero_grad(); loss.backward(); opt.step()
> E = F.normalize(centre.weight, dim=1)                 # unit rows: dot = cosine
> for w in ["cat", "dog", "car", "truck"]:
>     print(w, "->", words[(E @ E[idx[w]]).topk(2).indices[1].item()])   # cat -> dog, car -> truck
> ```
> "cat" and "dog" never appear in the same sentence, yet end up neighbours: they share contexts.

## Pitfalls

> [!PITFALL]
> - Passing float tensors to `nn.Embedding` (must be integer ids).
> - Comparing embeddings with raw dot products when their norms vary a lot; normalise or use cosine.
> - Assuming static word2vec vectors handle polysemy (they do not).
> - Mixing embeddings from two different models (or two versions of one model) in the same vector index: their spaces are unrelated, so similarities are meaningless.

> [!DEEP] What embedding experts know
> **word2vec is matrix factorisation.** Levy and Goldberg (2014) showed SGNS with \( k \) negatives is implicitly factorising the shifted pointwise mutual information matrix: at the optimum \( u_o^\top v_c = \operatorname{PMI}(c, o) - \log k \), where \( \operatorname{PMI}(c,o) = \log\frac{P(c,o)}{P(c)P(o)} \). GloVe (Pennington et al., 2014) factorises log co-occurrence counts directly. Neural and count-based methods are closer than they look.
>
> **Subwords.** fastText (Bojanowski et al., 2017) represents a word as the sum of its character n-gram vectors, so unseen and misspelled words still get sensible vectors. Modern LLMs sidestep the problem with subword tokenisers (BPE), so the vocabulary is closed.
>
> **Weight tying.** Language models often share the input embedding with the output projection (Press and Wolf, 2017): logits are \( h\,E^\top \). It saves \( Vd \) parameters and usually improves perplexity for small models; GPT-2 does this.
>
> **Contrastive embeddings.** Sentence and image embeddings for search are trained with InfoNCE: for a batch of \( B \) positive pairs, \( \mathcal{L} = -\log\frac{\exp(s(q, p^+)/\tau)}{\sum_{j=1}^{B}\exp(s(q, p_j)/\tau)} \), using the other examples in the batch as negatives (Sentence-BERT, CLIP, E5). The temperature \( \tau \) (often learned, ~0.01–0.07) controls how sharply near neighbours are separated; bigger batches mean more negatives and better embeddings.
>
> **Geometry quirks.** Contextual embeddings are anisotropic: they occupy a narrow cone, so even unrelated sentences can have cosine 0.6+ (Ethayarajh, 2019). Absolute cosine thresholds therefore do not transfer between models; calibrate per model or rank instead.
>
> **Serving at scale.** Exact nearest-neighbour search is \( O(Nd) \) per query; production uses approximate indexes such as HNSW graphs or IVF with product quantisation (FAISS, ScaNN). Matryoshka representation learning (Kusupati et al., 2022) trains embeddings whose first 64, 128, ... dimensions are each usable on their own, so you can truncate for cheap search and re-rank with the full vector.
>
> **Huge ID spaces.** Recommenders with billions of IDs use the hashing trick (several hash functions into a smaller table), sparse optimizers (`nn.Embedding(..., sparse=True)` with `SparseAdam`) and sharded tables across GPUs; embedding tables can be terabytes.

### Interview angle

"Why embeddings instead of one-hot?" Dense, low-dimensional, learned similarity, generalisation across related items. "Explain word2vec" (skip-gram, negative sampling). "How would you find similar items?" Normalise embeddings and do (approximate) nearest-neighbour search on cosine similarity.

> [!INTERVIEW]
> Connect the pieces: "an embedding is a bias-free Linear layer on one-hot inputs; word2vec trains it with a contrastive objective (real vs random pairs); modern retrieval embeddings use the same idea with in-batch negatives and a temperature, then serve with an ANN index like HNSW." That one sentence spans 2013 to today.

> [!REMEMBER]
> - Embedding = \( (V, d) \) table; lookup = one-hot × \( E \); only looked-up rows get gradient.
> - Similar contexts → similar vectors (distributional hypothesis); compare with cosine.
> - word2vec: skip-gram + negative sampling; static vectors. Transformers: contextual vectors.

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
- Weight tying :: Share the input embedding matrix with the output projection (logits = h Eᵀ); saves V·d params.
- InfoNCE :: Contrastive loss: softmax over similarity/τ of the positive vs in-batch negatives; trains retrieval embeddings (CLIP, E5).

# Seq2seq and the birth of attention
<!-- mins: 17 | tags: deep-learning, seq2seq, attention, bahdanau -->

> [!TLDR]
> Seq2seq maps one sequence to another of a different length with an encoder RNN and a decoder RNN. Squeezing the whole input into one fixed vector was the bottleneck. Attention removed it: at every output step the decoder scores all encoder states, softmaxes the scores into weights and takes a weighted average. Rename the parts query, keys and values and you have the core operation of the Transformer.

> [!DEF] Sequence-to-sequence model (seq2seq)
> A model that maps an input sequence to an output sequence of possibly different length, built from an encoder that reads the input into internal vectors and a decoder that generates the output one token at a time from them.
> *Example:* translating "the black cat" into "le chat noir".

> [!DEF] Attention (attention mechanism)
> A network operation that, for the current position, scores every element of a set of stored vectors for relevance, turns the scores into weights that sum to 1 with a softmax, and returns the weighted average; it lets a model pull information from any position directly.

> [!DEF] Context vector
> The weighted average of encoder states that attention produces at one decoder step: a summary of the input tailored to what the decoder needs at that moment.

> [!DEF] Query, key and value
> The three roles vectors play in attention: the query describes what the current position is looking for, each key is matched against the query to produce a score, and each value is the content returned, weighted by those scores.

## The problem

Translation maps a sequence to a sequence of a **different length** in a different order: "the black cat" -> "le chat noir". A single RNN produces one output per input step, so it cannot do this directly.

## Encoder-decoder (seq2seq)

Sutskever, Vinyals and Le (2014) and Cho et al. (2014) used two RNNs:

- The **encoder** reads the source sentence and ends with a final hidden state: a fixed-size vector meant to summarise the whole sentence.
- The **decoder** starts from that vector and generates the target one token at a time, feeding each generated token back in as the next input, until it emits an end-of-sentence token.

```diagram
{"type":"flow","title":"Seq2seq without attention","gap":[170,80],"nodes":[
 {"id":"e1","label":"enc","sub":"reads 'the'","col":0,"row":0},
 {"id":"e2","label":"enc","sub":"reads 'black'","col":1,"row":0},
 {"id":"e3","label":"enc","sub":"reads 'cat'","col":2,"row":0},
 {"id":"z","label":"h_final","sub":"one fixed-size vector","kind":"tensor","col":2,"row":1,"hl":true},
 {"id":"d1","label":"dec → le","sub":"input <s>","col":0,"row":2},
 {"id":"d2","label":"dec → chat","sub":"input 'le'","col":1,"row":2},
 {"id":"d3","label":"dec → noir","sub":"input 'chat'","col":2,"row":2}],
 "edges":[{"from":"e1","to":"e2","label":"h₁"},{"from":"e2","to":"e3","label":"h₂"},{"from":"e3","to":"z"},
 {"from":"z","to":"d1","label":"initial state","hl":true},{"from":"d1","to":"d2"},{"from":"d2","to":"d3"}],
 "caption":"Everything the decoder knows about the source must pass through h_final: the bottleneck."}
```

> [!DEF] Teacher forcing
> A way of training a sequence generator in which, at each step, the model is given the true previous token from the training data as input instead of the token it predicted itself.

> [!DEF] Beam search
> A decoding method that keeps the \( k \) highest-scoring partial outputs at every step, extends each with possible next tokens, and again keeps only the best \( k \), approximating the most probable whole sequence more closely than always taking the single best token (greedy decoding).

**Teacher forcing**: during training, the decoder is fed the **true** previous token rather than its own prediction, so every step learns from a correct context and training is stable (in a Transformer decoder it also lets all steps be trained in parallel). At inference you must feed back its own outputs, using greedy decoding or **beam search** (keep the \( k \) best partial translations at each step).

## The bottleneck

Everything the decoder knows about the source must squeeze through one fixed-size vector. Short sentences work. Quality dropped sharply on long sentences: the encoder forgets the beginning by the end. Sutskever et al. even found that reversing the source sentence helped, because it shortened the path between the first source and first target words. That hack is a hint about what was really needed.

## Bahdanau attention (2014)

Bahdanau, Cho and Bengio ("Neural Machine Translation by Jointly Learning to Align and Translate") asked: why force everything into one vector? Keep **all** encoder hidden states \( h_1 \dots h_S \) and let the decoder, at each output step, **look back** at them and pick what it needs.

> [!ANALOGY]
> A human translator does not memorise the sentence, close the book and then write. While writing each French word, their eyes go back to the relevant English words. Attention gives the decoder eyes.

At decoder step \( t \), with previous decoder state \( s_{t-1} \):

$$
\begin{aligned}
e_{tj} &= v^\top \tanh(W s_{t-1} + U h_j) && \text{1. score each source position (additive score)}\\
\alpha_{tj} &= \frac{\exp(e_{tj})}{\sum_{j'} \exp(e_{tj'})} && \text{2. softmax over } j \text{ (weights sum to 1)}\\
c_t &= \textstyle\sum_j \alpha_{tj}\, h_j && \text{3. context vector: weighted average}
\end{aligned}
$$

4. The decoder step uses \( c_t \) along with the previous token to produce \( s_t \) and the next word. \( W \), \( U \) and \( v \) are learned; \( S \) is the source length.

The weights \( \alpha_{tj} \) are a soft, differentiable **alignment**: when producing "chat" the model puts most weight on "cat". Nobody labels the alignment; it is learned end-to-end from translation pairs because it lowers the loss.

```diagram
{"type":"matrix","title":"Attention weights α (illustrative)","rows":["le","chat","noir"],"cols":["the","black","cat"],"scale":"heat","digits":2,
 "values":[[0.9,0.05,0.05],[0.05,0.1,0.85],[0.05,0.85,0.1]],"hl":[[1,2],[2,1]],
 "caption":"Row = output word, column = source word; each row sums to 1. The model learned that French puts the adjective after the noun: the alignment crosses."}
```

## Dot-product attention, worked by hand

Luong et al. (2015) simplified the score to a dot product: \( e_j = s \cdot h_j \). Example with three encoder states and a decoder query:

$$
\begin{aligned}
&h_1 = [1, 0],\quad h_2 = [0, 1],\quad h_3 = [1, 1],\qquad s = [2, 0]\\
&\text{scores: } s\cdot h_1 = 2,\quad s\cdot h_2 = 0,\quad s\cdot h_3 = 2\\
&\text{softmax: } e^2 = 7.389,\ e^0 = 1,\ e^2 = 7.389;\ \text{sum} = 15.778\\
&\alpha = [0.468,\ 0.063,\ 0.468]\\
&c = 0.468\,[1,0] + 0.063\,[0,1] + 0.468\,[1,1] = [0.937,\ 0.532]
\end{aligned}
$$

The query "asks for" the first dimension; \( h_1 \) and \( h_3 \) match and dominate the context.

```diagram
{"type":"flow","title":"Dot-product attention for one query","gap":[160,80],"nodes":[
 {"id":"q","label":"query s","sub":"(B, E)","kind":"tensor","col":0,"row":0},
 {"id":"k","label":"keys H","sub":"(B, S, E)","kind":"tensor","col":2,"row":0},
 {"id":"dot","label":"·","kind":"op","col":1,"row":0},
 {"id":"sc","label":"scores","sub":"(B, S)","kind":"tensor","col":1,"row":1},
 {"id":"sm","label":"softmax","sub":"over S","col":0,"row":1,"hl":true},
 {"id":"a","label":"weights α","sub":"(B, S), sum 1","kind":"tensor","col":0,"row":2},
 {"id":"ws","label":"Σ","kind":"op","col":1,"row":2},
 {"id":"v","label":"values H","sub":"(B, S, E)","kind":"tensor","col":2,"row":2},
 {"id":"c","label":"context","sub":"(B, E)","kind":"tensor","col":1,"row":3}],
 "edges":[{"from":"q","to":"dot"},{"from":"k","to":"dot"},{"from":"dot","to":"sc"},{"from":"sc","to":"sm"},{"from":"sm","to":"a"},
 {"from":"a","to":"ws"},{"from":"v","to":"ws"},{"from":"ws","to":"c"}],
 "caption":"Score, normalise, average. Here keys and values are the same encoder states; the Transformer gives them separate projections."}
```

> [!MATH] Why large dot products make softmax "peaky"
> If query and key components are independent with mean 0 and variance 1, then \( q \cdot k = \sum_{i=1}^{d} q_i k_i \) has mean 0 and variance \( d \). With \( d = 512 \) the scores have standard deviation about 22, softmax puts nearly all weight on the single largest score, and its gradient (which is \( \alpha_j(\delta_{jk} - \alpha_k) \)) is almost zero everywhere. Dividing by \( \sqrt{d} \) restores unit variance: that is the "scaled" in scaled dot-product attention.

## The vocabulary that carried forward

Rename the pieces and you have the transformer's core operation:

- **Query**: what the current step is looking for (decoder state \( s \)).
- **Keys**: what each position offers for matching (encoder states \( h_j \), used in the score).
- **Values**: what each position contributes if selected (also \( h_j \) here).
- Output = softmax(query · keys) weighted sum of values.

> [!KEY]
> Attention is a soft, differentiable dictionary lookup: compare the query with every key, turn the similarities into weights, return the weighted mix of values. Because every position is one hop away, distance in the sequence stops mattering.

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

> [!TRY] Reproduce the hand example, then make softmax peaky
> ```python
> H = torch.tensor([[[1., 0.], [0., 1.], [1., 1.]]])   # (B=1, S=3, E=2)
> s = torch.tensor([[2., 0.]])                         # (B=1, E=2)
> context, alpha = dot_attention(s, H)
> print(alpha)     # tensor([[0.4683, 0.0634, 0.4683]])
> print(context)   # tensor([[0.9366, 0.5317]])
> ```
> Now scale the query to `[20, 0]` and watch the weights become nearly one-hot. Large dot products make softmax "peaky", which is why the transformer divides scores by \( \sqrt{d} \).

## From here to transformers

> [!DEF] Self-attention
> Attention in which the queries, keys and values all come from the same sequence, so every position builds its new representation by looking at every other position of its own input.

In 2017, "Attention Is All You Need" (Vaswani et al.) asked: if attention gives direct access to every position, why keep the RNN at all? The transformer drops recurrence and uses **self-attention**, where every position in a sequence attends to every other position in the same sequence, with learned query, key and value projections, multiple heads, and scaled dot products. All positions are processed in parallel.

That architecture, its components (multi-head attention, positional encodings, causal masks, the residual + LayerNorm block, the feed-forward/SwiGLU sublayer) and the LLMs built on it are covered in detail in the **GenAI track**. You now have every prerequisite: embeddings, softmax, residual connections, LayerNorm, and attention as a weighted average.

## Pitfalls

> [!PITFALL]
> - Applying softmax over the wrong dimension (over batch or features instead of source positions).
> - Forgetting to mask padding positions, so the model attends to padding.
> - Thinking attention weights are a reliable explanation of model reasoning. They are a useful signal, not a proof.
> - Masking with a large negative number in fp16 (for example `-1e9`) overflows to `-inf` or NaN; use `torch.finfo(dtype).min` or `float("-inf")` with care (a row that is fully masked then gives NaN).

> [!DEEP] Attention before and around the Transformer
> **Kernel regression, 1964.** Nadaraya–Watson regression predicts \( \hat{y}(x) = \sum_i \frac{K(x, x_i)}{\sum_j K(x, x_j)}\, y_i \): a similarity-weighted average of stored values. With \( K(q, k) = \exp(q \cdot k) \) this is exactly dot-product attention. d2l.ai teaches attention from this angle: queries, keys and values are just a learned, high-dimensional kernel smoother.
>
> **Score functions.** Luong et al. (2015) compared dot \( s^\top h \), general \( s^\top W h \) and concat (Bahdanau's additive). Additive attention behaves better for large \( d \) without scaling; scaled dot-product is as good once divided by \( \sqrt{d} \) and far faster as a single matmul. Luong also proposed "input feeding" (feeding the previous context vector into the next decoder step) and local attention over a window.
>
> **Exposure bias.** Teacher forcing trains on perfect prefixes, but inference conditions on the model's own (possibly wrong) prefixes. Scheduled sampling (Bengio et al., 2015) mixes in model predictions during training; in practice large models simply train on enough data that this matters less.
>
> **Beam search details.** Raw log-probability sums favour short outputs, so beams use length normalisation, \( \frac{1}{|y|^{\alpha}}\sum_t \log p(y_t \mid y_{<t}, x) \) with \( \alpha \approx 0.6\text{–}1 \) (GNMT), and sometimes a coverage penalty that discourages ignoring source words.
>
> **Copying.** Pointer networks (Vinyals et al., 2015) and pointer-generator summarisers (See et al., 2017) use the attention distribution itself as an output distribution over input positions, so the model can copy rare names and numbers from the source.
>
> **Is attention explanation?** Jain and Wallace (2019) showed very different attention maps can give the same predictions; Wiegreffe and Pinter (2019) replied that this depends on how you test. The consensus: attention weights show where information was read from, not why a decision was made.
>
> **Cost.** Each decoder step attends over \( S \) source states, so a full translation costs \( O(S \cdot T) \) score computations: the same quadratic-in-length cost that self-attention later made famous.

### Interview angle

"What problem did attention solve in seq2seq?" The fixed-size bottleneck vector: the decoder could not access the details of long inputs. "Walk through attention computation": score, softmax, weighted sum, then name query, key, value. A follow-up: "Why scale dot products by sqrt(d)?" To keep score variance around 1 so softmax does not saturate.

> [!INTERVIEW]
> Give the computation with shapes: "query (B, E), keys (B, S, E): `H @ s.unsqueeze(-1)` gives scores (B, S); mask padding to −inf; softmax over S; `alpha.unsqueeze(1) @ H` gives the context (B, E)." Then add the variance argument for \( \sqrt{d} \). Shapes plus one derivation is exactly what interviewers probe.

> [!REMEMBER]
> - Seq2seq bottleneck: the whole source squeezed into one vector; attention lets every output step read every source state.
> - Attention = score (dot or additive) → softmax over positions → weighted sum of values.
> - Scale dot products by \( \sqrt{d} \) so softmax does not saturate; always mask padding.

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
- Why scale by √d :: q·k of d unit-variance components has variance d; dividing by √d keeps softmax from saturating.
- Attention as kernel regression :: Nadaraya–Watson: similarity-weighted average of stored values; exp(q·k) kernel gives dot-product attention.

# Autoencoders, VAEs and GANs: generative models before diffusion
<!-- mins: 20 | tags: deep-learning, autoencoder, vae, gan, generative -->

> [!TLDR]
> Generative models learn the data distribution so they can create new samples. An autoencoder compresses through a bottleneck but its latent space is not sampleable. A VAE makes it sampleable by encoding to a Gaussian and adding a KL penalty, trained through the reparameterisation trick. A GAN trains a generator against a discriminator: sharp samples, unstable training. Both survive as parts of today's diffusion systems.

> [!DEF] Generative model
> A model that learns the probability distribution of its training data well enough to produce new samples that look as if they came from it, as opposed to a discriminative model, which only predicts a label for a given input.
> *Example:* a model that outputs photos of faces that do not exist.

> [!DEF] Autoencoder
> A neural network trained to reproduce its own input at its output after squeezing it through a narrow middle layer (the bottleneck), so the encoder half must learn a compact code and the decoder half must rebuild the input from it.

> [!DEF] Variational autoencoder (VAE)
> An autoencoder whose encoder outputs a probability distribution (a mean and a variance per latent dimension) rather than a single code, trained with an extra penalty that keeps those distributions close to a standard normal, so that decoding random normal samples yields realistic new data.

> [!DEF] Generative adversarial network (GAN)
> A generative model made of two networks trained against each other: a generator that turns random noise into fake samples, and a discriminator that tries to tell real samples from fakes; the generator improves by learning to fool the discriminator.

## The problem

Everything so far was **discriminative**: given \( x \), predict \( y \). **Generative** models learn the data distribution itself so they can produce new samples (faces that do not exist), compress data, fill in missing parts, or flag inputs that look unlike the training data. Three families came before today's diffusion models and LLMs: autoencoders, VAEs and GANs.

## Autoencoders

An autoencoder learns to copy its input to its output through a narrow **bottleneck**:

```diagram
{"type":"flow","title":"Autoencoder","gap":[150,80],"nodes":[
 {"id":"x","label":"x","sub":"784 pixels","kind":"tensor","col":0,"row":0},
 {"id":"enc","label":"encoder","col":1,"row":0},
 {"id":"z","label":"z","sub":"32 numbers","kind":"tensor","col":2,"row":0,"hl":true},
 {"id":"dec","label":"decoder","col":2,"row":1},
 {"id":"xh","label":"x̂","sub":"784 pixels","kind":"tensor","col":1,"row":1},
 {"id":"loss","label":"loss = ‖x − x̂‖²","kind":"note","col":0,"row":1}],
 "edges":[{"from":"x","to":"enc"},{"from":"enc","to":"z"},{"from":"z","to":"dec"},{"from":"dec","to":"xh"},{"from":"xh","to":"loss","style":"dashed"},{"from":"x","to":"loss","style":"dashed"}],
 "caption":"The bottleneck forces a compact code: 784 numbers must be rebuilt from 32. No labels needed."}
```

$$
\mathcal{L}_{\text{recon}} = \frac{1}{n}\sum_{i=1}^{n} (x_i - \hat{x}_i)^2
$$

Because \( z \) is much smaller than \( x \), the network cannot memorise pixel by pixel. It must learn a compact code capturing the most important structure. No labels are needed: this is **self-supervised** learning.

Uses:

- **Dimensionality reduction**: a non-linear generalisation of PCA. (A linear autoencoder with MSE loss learns the same subspace as PCA.)
- **Denoising**: corrupt the input, train to reconstruct the clean version.
- **Anomaly detection**: train on normal data; inputs with high reconstruction error are suspicious (fraud, defects).

> [!DEF] Latent space
> The space of internal codes a model uses to represent its inputs, usually much lower-dimensional than the data; each point in it is a latent vector \( z \) that a decoder can turn back into a data-like output.

Why not generate by feeding random \( z \) into the decoder? Because the plain autoencoder's latent space has no imposed structure. Codes of real images sit in scattered islands; a random \( z \) usually lands in a gap and decodes to garbage.

## Variational autoencoders (VAE)

> [!DEF] Kullback–Leibler divergence (KL divergence)
> A non-negative measure of how much one probability distribution \( q \) differs from a reference distribution \( p \): the expected extra log-loss from using \( p \) where \( q \) is the truth. It is zero only when they are identical and is not symmetric.
> *Example:* \( \mathrm{KL}(\mathcal{N}(1,1)\,\|\,\mathcal{N}(0,1)) = 0.5 \).

Kingma and Welling (2013) made the latent space usable for sampling. Two changes:

1. The encoder outputs a **distribution** for each input, a mean \( \mu \) and a log-variance \( \log\sigma^2 \) per latent dimension, instead of a single point.
2. The loss adds a **KL divergence** term that pulls each of these distributions towards a standard normal \( \mathcal{N}(0, I) \).

$$
\mathcal{L} = \underbrace{\text{recon}(x, \hat{x})}_{\text{be accurate}} + \underbrace{\mathrm{KL}\big(\mathcal{N}(\mu, \sigma^2)\,\|\,\mathcal{N}(0, 1)\big)}_{\text{stay near the prior}}, \qquad \mathrm{KL}_{\text{per dim}} = -\tfrac{1}{2}\left(1 + \log\sigma^2 - \mu^2 - \sigma^2\right)
$$

The two terms pull against each other. Reconstruction wants distinct, precise codes. KL wants every code to look like \( \mathcal{N}(0, 1) \), so codes overlap and fill the space smoothly. The result: sampling \( z \sim \mathcal{N}(0, I) \) and decoding gives plausible new data, and walking between two codes morphs smoothly.

KL check by hand: \( \mu = 0, \log\sigma^2 = 0 \) (exactly standard normal) gives \( -\frac{1}{2}(1 + 0 - 0 - 1) = 0 \). \( \mu = 1, \log\sigma^2 = 0 \) gives \( -\frac{1}{2}(1 + 0 - 1 - 1) = 0.5 \): penalised for drifting from the origin.

> [!MATH] Where the VAE loss comes from: the ELBO
> We want to maximise \( \log p_\theta(x) = \log\int p_\theta(x \mid z)\,p(z)\,dz \), which is intractable. Introduce the encoder \( q_\phi(z \mid x) \) and apply Jensen's inequality:
> $$
> \log p_\theta(x) \ge \mathbb{E}_{q_\phi(z\mid x)}\big[\log p_\theta(x \mid z)\big] - \mathrm{KL}\big(q_\phi(z \mid x)\,\|\,p(z)\big) = \text{ELBO}
> $$
> The gap is exactly \( \mathrm{KL}(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)) \ge 0 \). The first term is the reconstruction (BCE for Bernoulli pixels, MSE for Gaussian); the second is the KL penalty. For two Gaussians it has the closed form above, summed over latent dimensions. Minimising the VAE loss = maximising a lower bound on the data log-likelihood.

## The reparameterisation trick

> [!DEF] Reparameterisation trick
> A way to make random sampling differentiable: instead of drawing \( z \) directly from \( \mathcal{N}(\mu, \sigma^2) \), draw parameter-free noise \( \epsilon \sim \mathcal{N}(0,1) \) and compute \( z = \mu + \sigma\epsilon \), so gradients can flow back to \( \mu \) and \( \sigma \).

The encoder outputs \( \mu \) and \( \sigma \), then we **sample** \( z \). You cannot backprop through a random sampling step. Rewrite it so the randomness is an input:

$$
\epsilon \sim \mathcal{N}(0, I) \ \ \text{(sampled, no parameters)}, \qquad z = \mu + \sigma \odot \epsilon \ \ \text{(deterministic, differentiable in } \mu, \sigma)
$$

```diagram
{"type":"flow","title":"VAE forward pass with the reparameterisation trick","gap":[122,78],"nodes":[
 {"id":"x","label":"x","kind":"tensor","col":0,"row":0},
 {"id":"enc","label":"encoder","col":1,"row":0},
 {"id":"mu","label":"μ","kind":"tensor","col":2,"row":0},
 {"id":"lv","label":"log σ²","kind":"tensor","col":1,"row":1},
 {"id":"eps","label":"ε ~ N(0, I)","sub":"no gradient needed","kind":"external","col":0,"row":2},
 {"id":"mul","label":"×","kind":"op","col":1,"row":2},
 {"id":"add","label":"+","kind":"op","col":2,"row":2,"hl":true},
 {"id":"z","label":"z","kind":"tensor","col":3,"row":2},
 {"id":"dec","label":"decoder → x̂","col":3,"row":1}],
 "edges":[{"from":"x","to":"enc"},{"from":"enc","to":"mu"},{"from":"enc","to":"lv"},
 {"from":"lv","to":"mul","label":"σ = exp(½ log σ²)"},{"from":"eps","to":"mul"},{"from":"mul","to":"add","label":"σ·ε"},
 {"from":"mu","to":"add"},{"from":"add","to":"z"},{"from":"z","to":"dec"}],
 "caption":"Randomness enters from the side (ε). The path from the loss back to μ and σ is only × and +, so ordinary backprop works."}
```

Now gradients flow into \( \mu \) and \( \sigma \) through ordinary multiply and add. This trick appears throughout ML wherever sampling must be differentiated.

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

- The **generator** \( G \) turns random noise \( z \) into a fake sample \( G(z) \).
- The **discriminator** \( D \) sees real and fake samples and outputs the probability that its input is real.

\( D \) is trained to tell real from fake. \( G \) is trained to fool \( D \). As \( D \) gets better at spotting fakes, \( G \) must produce more realistic samples.

> [!ANALOGY]
> A forger and a detective. Every time the detective learns a new tell, the forger fixes it. If they improve together, the forgeries become indistinguishable from the real thing. If the detective gets too good too fast, the forger gets no useful feedback and gives up.

```diagram
{"type":"flow","title":"GAN: two networks, one game","gap":[160,80],"nodes":[
 {"id":"z","label":"z ~ N(0, I)","kind":"tensor","col":0,"row":0},
 {"id":"g","label":"Generator G","col":1,"row":0},
 {"id":"fake","label":"fake image","kind":"tensor","col":2,"row":0},
 {"id":"real","label":"real image","kind":"store","col":2,"row":2},
 {"id":"d","label":"Discriminator D","col":2,"row":1,"hl":true},
 {"id":"p","label":"P(real)","kind":"tensor","col":1,"row":1}],
 "edges":[{"from":"z","to":"g"},{"from":"g","to":"fake"},{"from":"fake","to":"d"},{"from":"real","to":"d"},{"from":"d","to":"p"},
 {"from":"p","to":"g","label":"gradient: fool D","style":"dashed"}],
 "caption":"D learns real → 1, fake → 0. G never sees real data: it learns only through D's gradient."}
```

The original objective is a minimax game:

$$
\min_G \max_D \; \mathbb{E}_{x \sim p_{\text{data}}}\big[\log D(x)\big] + \mathbb{E}_{z \sim p(z)}\big[\log(1 - D(G(z)))\big]
$$

In practice \( G \) maximises \( \log D(G(z)) \) instead (the "non-saturating" loss), because early on \( D \) rejects fakes easily and \( \log(1 - D(G(z))) \) has almost no gradient.

```diagram
{"type":"plot","title":"Generator loss vs how real D thinks the fake is","x":[0.01,0.99],"y":[-4.7,4.7],"xlabel":"D(G(z))","ylabel":"generator loss","series":[
 {"label":"saturating: log(1 − D)","fn":"log(1-x)"},
 {"label":"non-saturating: −log D","fn":"-log(x)"}],
 "marks":[{"x":0.05,"label":"early training"},{"y":0}],
 "caption":"Early on D(G(z)) ≈ 0. There the saturating curve is nearly flat (tiny gradient) while −log D is steep: same fixed point, much stronger signal."}
```

> [!MATH] What the GAN game is minimising
> For a fixed \( G \), maximise \( \int p_{\text{data}}(x)\log D(x) + p_g(x)\log(1 - D(x))\,dx \) pointwise: \( a\log y + b\log(1-y) \) peaks at \( y = a/(a+b) \), so
> $$
> D^*(x) = \frac{p_{\text{data}}(x)}{p_{\text{data}}(x) + p_g(x)}
> $$
> Plugging \( D^* \) back in gives \( -\log 4 + 2\,\mathrm{JSD}(p_{\text{data}}\,\|\,p_g) \). So with an optimal discriminator, the generator minimises the Jensen–Shannon divergence, which is zero only when \( p_g = p_{\text{data}} \) (then \( D^* = 1/2 \) everywhere).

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

> [!TRY] Sample and interpolate with a VAE
> Train the VAE on MNIST for 10 epochs (`transforms.ToTensor()` only, so pixels stay in [0, 1] for BCE), then decode a grid of random \( z \) and display it with `torchvision.utils.make_grid`. Next, encode two digits and decode 10 points on the line between their \( \mu \) vectors.
>
> First, confirm the KL formula and the reparameterisation gradient on their own:
> ```python
> import torch
> mu = torch.tensor([0., 1.], requires_grad=True); logvar = torch.zeros(2, requires_grad=True)
> kl = -0.5 * (1 + logvar - mu**2 - logvar.exp())     # per-dimension KL
> print(kl)                                           # tensor([0.0000, 0.5000])
> eps = torch.randn(10000, 2)                         # (N, 2) noise, no grad
> z = mu + torch.exp(0.5 * logvar) * eps              # reparameterised samples
> z.pow(2).mean(0).sum().backward()                  # sum over dims of E[z_d^2] = mu_d^2 + sigma_d^2
> print(mu.grad, logvar.grad)                         # ≈ [0, 2] = 2·mu and ≈ [1, 1] = sigma^2
> ```

## Pitfalls

> [!PITFALL]
> - Using `Normalize` (negative pixel values) with a sigmoid output and BCE loss in a VAE.
> - Forgetting `.detach()` on fakes in the discriminator step (wasted computation and unintended generator gradients).
> - Judging a GAN by its loss values instead of looking at samples and using metrics like FID.
> - Averaging the VAE reconstruction over pixels (`reduction="mean"`) but summing the KL: the KL then dominates by a factor of 784 and every sample decodes to the same blurry average.

> [!DEEP] What generative-model experts know
> **β-VAE and posterior collapse.** Weighting the KL by \( \beta > 1 \) (Higgins et al., 2017) encourages disentangled latents at the cost of reconstruction. With powerful autoregressive decoders (text VAEs) the opposite failure appears: the decoder ignores \( z \) and the KL goes to 0 ("posterior collapse"). Fixes: KL annealing from 0 to 1 (Bowman et al., 2016) and "free bits" that stop penalising KL below a floor per dimension.
>
> **VQ-VAE.** van den Oord et al. (2017) replace the Gaussian latent with the nearest vector from a learned codebook and pass gradients through the non-differentiable lookup with the straight-through estimator. Discrete image tokens from VQ-VAE/VQGAN fed DALL·E 1, MaskGIT and many multimodal LLMs' image tokenisers.
>
> **Latent diffusion uses both families.** Stable Diffusion's autoencoder downsamples 8× (a 512×512×3 image becomes a 64×64×4 latent) with a light KL penalty plus a perceptual loss and a patch-GAN discriminator loss to keep details sharp; diffusion then runs in that latent space, about 48× fewer values than pixels.
>
> **Why GAN training is unstable.** Real images lie on a thin manifold; early on the real and fake distributions barely overlap, the JSD saturates at \( \log 2 \) and gives no useful gradient. WGAN (Arjovsky et al., 2017) minimises the Earth-Mover distance instead, which requires a 1-Lipschitz critic: first via weight clipping, then via a gradient penalty \( \lambda(\lVert\nabla_{\hat{x}} D(\hat{x})\rVert_2 - 1)^2 \) on interpolated points (WGAN-GP, Gulrajani et al., 2017). Spectral normalisation (Miyato et al., 2018) enforces the Lipschitz bound per layer cheaply and became the default.
>
> **Evaluating samples.** FID (Heusel et al., 2017) fits Gaussians to Inception features of real and generated images and computes \( \lVert\mu_r - \mu_g\rVert^2 + \operatorname{Tr}\!\left(\Sigma_r + \Sigma_g - 2(\Sigma_r\Sigma_g)^{1/2}\right) \). Lower is better; it rewards both quality and diversity, is biased for small sample counts (use 50K samples), and depends on the exact Inception weights and resizing, so only compare FIDs computed the same way.
>
> **GANs did not disappear.** Adversarial losses still sharpen VAE decoders, power super-resolution, and distil many-step diffusion models into 1–4-step samplers (adversarial diffusion distillation, SDXL-Turbo, 2023).

### Interview angle

"Explain the reparameterisation trick" and "what are the two terms of the VAE loss?" are standard. For GANs: "describe the training loop", "what is mode collapse?", and "why did diffusion models overtake GANs?" (stable training and better coverage of the distribution).

> [!INTERVIEW]
> Show you know the theory under the recipes: "the VAE loss is the negative ELBO, a lower bound on \( \log p(x) \); the GAN with an optimal discriminator minimises the Jensen–Shannon divergence, which gives no gradient when the distributions do not overlap, hence WGAN and spectral norm." Then connect to today: Stable Diffusion's VAE plus a GAN loss.

> [!REMEMBER]
> - Autoencoder: bottleneck reconstruction; latent space not sampleable.
> - VAE: loss = reconstruction + KL to \( \mathcal{N}(0, I) \) (negative ELBO); \( z = \mu + \sigma\epsilon \) makes sampling differentiable.
> - GAN: G vs D minimax; use the non-saturating G loss; watch for instability and mode collapse.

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
- ELBO :: log p(x) ≥ E_q[log p(x|z)] − KL(q(z|x) ‖ p(z)); the VAE loss is its negative.
- Optimal GAN discriminator :: D*(x) = p_data / (p_data + p_g); then G minimises 2·JSD − log 4.

# Reading real deep learning code
<!-- mins: 19 | tags: pytorch, code-reading, resnet, training-script -->

> [!TLDR]
> Reading model code is a procedure, not a talent: find the entry point and config, inventory the submodules in `__init__`, trace a concrete input's shape through every line of `forward`, identify the loss and what the outputs mean, then check the loop against the five canonical steps. Run it tiny with shape hooks to confirm. Most real bugs show up as a shape, mode, device or dimension mistake.

> [!DEF] Residual block
> The repeating unit of a ResNet-style network: a short stack of layers (for example conv, norm, ReLU, conv, norm) whose output is added to the block's own input through a shortcut, with a 1×1 convolution on the shortcut when the shapes differ.

> [!DEF] Hyperparameter
> A setting chosen by the engineer before or around training rather than learned by gradient descent, such as the learning rate, batch size, number of layers or weight-decay strength.

> [!DEF] Forward hook
> A callback function registered on a PyTorch module that runs automatically after the module's `forward`, receiving its inputs and output; used to print shapes, record activations or modify outputs without editing the model code.

> [!DEF] Global average pooling
> A layer that averages each channel's entire feature map down to a single number, turning a (N, C, H, W) tensor into (N, C) regardless of the image size; CNNs use it before the final linear classifier.

## The problem

You will spend far more time reading model code (from papers, GitHub, colleagues, or an AI assistant) than writing it from scratch. Reading fluently is a learnable procedure: inventory the modules in `__init__`, trace shapes through `forward`, then check the training loop against the canonical five steps.

> [!ANALOGY] For a C++ reader
> An `nn.Module` is a class whose constructor allocates the members (layers own their weight tensors) and whose `forward` is `operator()`. `nn.Sequential` is a pipeline of functors. Reading `__init__` is reading the member declarations; reading `forward` is reading the one method that matters, with tensor shapes playing the role of types.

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

> [!MATH] Why the conv bias is redundant before BatchNorm
> For one channel, the conv output is \( u = w * x + b \). BatchNorm computes \( \gamma\,\frac{u - \mu_B}{\sigma_B} + \beta \), where \( \mu_B \) is the batch mean of \( u \). Since \( \mu_B = \operatorname{mean}(w * x) + b \), the \( b \) cancels in \( u - \mu_B \), and \( \sigma_B \) does not depend on \( b \) either. The output is identical for every \( b \), so the gradient with respect to \( b \) is exactly zero: a wasted parameter.

Shape trace for `BasicBlock(64, 128, stride=2)` on `x` of shape `(8, 64, 32, 32)`:

```diagram
{"type":"flow","title":"Shape tracking through BasicBlock(64, 128, stride=2)","gap":[190,74],"nodes":[
 {"id":"x","label":"x (8, 64, 32, 32)","kind":"tensor","col":0,"row":0},
 {"id":"a","label":"(8, 128, 16, 16)","sub":"conv1 3×3 s2, bn1, relu","kind":"tensor","col":0,"row":1},
 {"id":"b","label":"(8, 128, 16, 16)","sub":"conv2 3×3 s1, bn2","kind":"tensor","col":0,"row":2},
 {"id":"s","label":"(8, 128, 16, 16)","sub":"shortcut: 1×1 conv s2, bn","kind":"tensor","col":1,"row":1},
 {"id":"add","label":"+","kind":"op","col":1,"row":2,"hl":true},
 {"id":"y","label":"out (8, 128, 16, 16)","sub":"relu","kind":"tensor","col":1,"row":3}],
 "edges":[{"from":"x","to":"a"},{"from":"a","to":"b"},{"from":"b","to":"add"},{"from":"x","to":"s","label":"x itself"},{"from":"s","to":"add"},{"from":"add","to":"y"}],
 "caption":"Both branches must arrive at exactly the same shape before the +. That constraint is why the 1×1 strided shortcut exists."}
```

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

```diagram
{"type":"stack","title":"SmallResNet: where the parameters live","layers":[
 {"label":"fc: Linear(256 → 10)","sub":"2,570","tag":"out"},
 {"label":"global avg pool → (N, 256)","sub":"0"},
 {"label":"layer3 → (N, 256, 8, 8)","sub":"2,099,712","hl":true},
 {"label":"layer2 → (N, 128, 16, 16)","sub":"525,568"},
 {"label":"layer1 → (N, 64, 32, 32)","sub":"147,968"},
 {"label":"stem → (N, 64, 32, 32)","sub":"1,856","tag":"in"}],
 "caption":"Doubling channels quadruples conv parameters (C_in·C_out), so the last stage holds ~76% of the 2.78M weights, while the early high-resolution stages dominate FLOPs."}
```

> [!KEY]
> When you read a model, always produce two numbers per stage: output shape and parameter count. Shapes catch bugs; parameter counts tell you where capacity and memory go.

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

```diagram
{"type":"mindmap","center":"Code review","width":520,"branches":[
 {"label":"Loss","items":["No softmax before CE","Logits (N, C), labels int64 (N,)","Right reduction"],"hl":true},
 {"label":"Modes","items":["train() / eval()","no_grad in eval","BN, dropout"]},
 {"label":"Optimizer","items":["zero_grad each step","scheduler after step","right param groups"]},
 {"label":"Devices","items":["model + batch same device","new tensors: device=x.device"]},
 {"label":"Shapes","items":["reduce over right dim","(N,) vs (N, 1) broadcast","ModuleList, not list"]},
 {"label":"Data","items":["no augment in val","test set touched once","loss.item() for logs"]}]}
```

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

> [!TRY] Trace, then compare with your predictions
> Instantiate `SmallResNet`, attach the shape hook, and run a `(2, 3, 32, 32)` tensor through it. Compare the printed shapes to the comments. Then load `torchvision.models.resnet18()` and `print` it: identify the stem, the four stages, the downsampling shortcuts (`downsample`) and the head.
>
> Before running, predict the parameter counts and then check them:
> ```python
> blk = BasicBlock(64, 128, stride=2)
> print(sum(p.numel() for p in blk.parameters()))            # 230,144
> # = 73,728 (conv1) + 147,456 (conv2) + 8,192 (1x1 shortcut) + 3 BNs x 256
> m = SmallResNet()
> for name, child in m.named_children():
>     print(f"{name:7s} {sum(p.numel() for p in child.parameters()):>10,}")
> ```

## Pitfalls

> [!PITFALL] Bugs that only show up when you read carefully
> - `x.view(B, T, H, D).transpose(1, 2)` followed by another `.view(...)` raises "not contiguous"; the fix is `.reshape` or `.contiguous().view`, but check that the dimension order is really what the author intended.
> - In-place ops (`x += y`, `relu(inplace=True)`) on a tensor autograd still needs: "one of the variables needed for gradient computation has been modified by an inplace operation".
> - `load_state_dict(..., strict=False)` silently skips mismatched keys: a typo means an untrained layer. Print the returned `missing_keys` and `unexpected_keys`.
> - Buffers vs parameters: running statistics or masks stored as plain tensor attributes do not move with `.to(device)` and are not saved; they need `register_buffer`.

> [!DEEP] Reading research and production codebases
> **Optimizer setup tells you the recipe.** Look for a `configure_optimizers`-style function: well-tuned code (nanoGPT, timm, HF) applies weight decay to weight matrices and conv kernels but not to biases or norm gains. nanoGPT's rule is simply "decay every parameter with 2 or more dimensions". Two parameter groups, one with `weight_decay=0.0`, is the giveaway.
>
> **Initialisation hides in `_init_weights` / `model.apply(fn)`.** GPT-2-style code scales the output projection of each residual branch by \( 1/\sqrt{2L} \) for \( L \) layers so the residual stream variance does not grow with depth; ResNet code often zero-initialises the last BN's \( \gamma \) in each block so every block starts as the identity.
>
> **einsum strings are shape annotations.** `torch.einsum("bhqd,bhkd->bhqk", q, k)` reads: for each batch \( b \) and head \( h \), dot every query \( q \) with every key \( k \) over \( d \). Indices that disappear from the output are summed. Rewrite unfamiliar einsums as matmuls with explicit shapes to check them.
>
> **Fast paths.** `F.scaled_dot_product_attention` dispatches to FlashAttention or memory-efficient kernels; `torch.compile` may "graph break" on Python side effects (printing, `.item()`, data-dependent control flow), silently losing speed; `torch.inference_mode()` is a stricter, faster `no_grad` for serving.
>
> **Hugging Face conventions.** A `Config` dataclass holds every size; `PreTrainedModel.from_pretrained` builds the model on the meta device and loads weights; `forward` returns a `ModelOutput` dataclass (`outputs.logits`, `outputs.loss` when labels are passed, with the shift-by-one for causal LMs done inside). Knowing that the loss is computed inside `forward` explains many "where is the loss?" moments.
>
> **Distributed guards.** `if rank == 0:` around logging and checkpointing, `DistributedSampler.set_epoch(epoch)` each epoch (forgetting it repeats the same shuffle), and `model.module` to reach the wrapped model inside DDP. Ignore these on a first read, but check them when results differ between 1 and 8 GPUs.
>
> **Profiling beats guessing.** `torch.profiler.profile` with `record_shapes=True` shows which ops dominate time and memory; a data loader that keeps the GPU idle shows up as gaps between kernels.

### Interview angle

Interviewers increasingly show a model snippet and ask for the output shape, the parameter count, or the bug. Narrate: inventory, shape trace, loss, loop. Common planted bugs: double softmax, missing `eval()`, wrong `dim`, shape mismatch in a residual add, labels with the wrong dtype.

> [!INTERVIEW]
> Think aloud in shapes: "input (8, 64, 32, 32); conv1 has stride 2 so (8, 128, 16, 16); the shortcut must match, hence the 1×1 stride-2 conv; parameters are dominated by the two 3×3 convs, about 221K of the 230K." Being able to count and shape-check on the spot is the fastest way to signal fluency.

> [!REMEMBER]
> - Procedure: entry point/config → inventory `__init__` → shape-trace `forward` → identify loss → check the loop → run tiny.
> - Per stage, know output shape and parameter count; residual adds require identical shapes.
> - Usual planted bugs: softmax before CE, missing eval/no_grad, wrong dim, device mismatch, int64 labels.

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
- `load_state_dict(strict=False)` danger :: Silently skips mismatched keys; always inspect missing_keys and unexpected_keys.
- `register_buffer` :: Stores non-trainable state (running stats, masks) that moves with `.to()` and is saved in the state_dict.

# Deep learning interview rapid-fire
<!-- mins: 18 | tags: deep-learning, interview, review -->

> [!TLDR]
> Thirty-second answers to the deep learning questions that come up again and again: foundations, optimisation, regularisation, architectures, PyTorch practice and the numbers to quote. Cover each answer, say yours out loud, then compare. Every answer points back to a full lesson.

> [!DEF] Degradation problem
> The observation (He et al., 2015) that making a plain network without shortcuts deeper beyond a point raises its training error, not just its test error, so it is an optimisation failure rather than overfitting; residual connections solve it.
> *Example:* a 56-layer plain CNN trained worse than a 20-layer one on CIFAR-10.

> [!DEF] Monte Carlo dropout (MC dropout)
> Keeping dropout switched on at prediction time, running the same input through the network many times, and using the spread of the predictions as an estimate of the model's uncertainty.

## How to use this lesson

Short questions that appear in ML engineer and applied scientist interviews, with the answer you should be able to give in about 30 seconds. Cover the answer, say yours out loud, then compare. Each points back to an earlier lesson.

```diagram
{"type":"mindmap","center":"Interview","width":520,"branches":[
 {"label":"Foundations","items":["non-linearity","backprop","vanishing grads","init"]},
 {"label":"Optimisation","items":["SGD vs Adam","AdamW","warmup","clipping"]},
 {"label":"Regularisation","items":["dropout","BN vs LN","weight decay","augment"]},
 {"label":"Architectures","items":["CNN","ResNet","LSTM","attention"],"hl":true},
 {"label":"Practice","items":["eval vs no_grad","NaN loss","OOM","DDP vs FSDP"]},
 {"label":"Modern","items":["double descent","pre-norm","ViT","mixed precision"]}]}
```

> [!KEY] The shape of a great 30-second answer
> One-sentence definition, the mechanism in one line (often a formula), one number or trade-off, one modern connection. For example: "Residual connections: \( y = x + F(x) \); the Jacobian is \( I + \partial F/\partial x \), so gradients have a direct path; that is why 100+ layer ResNets and every Transformer train."

## Foundations

**Why do neural networks need non-linear activations?** Without them, stacked linear layers collapse to one linear map \( W'x + b' \), so depth adds no expressive power.

**Why ReLU over sigmoid in hidden layers?** ReLU does not saturate for positive inputs (gradient 1), is cheap, and gives sparse activations. Sigmoid's gradient is at most 0.25 and vanishes when saturated.

**What is the vanishing gradient problem?** Backprop multiplies per-layer factors; if they are below 1, gradients shrink exponentially with depth and early layers stop learning. Fixes: ReLU, good init, normalisation, residual connections, LSTMs for sequences.

**Explain backpropagation.** Forward pass caches intermediates; backward pass starts at \( \partial L/\partial L = 1 \) and applies the chain rule in reverse topological order, upstream gradient times local derivative, summing at fan-out. The backward pass costs roughly twice the forward pass.

**Why not initialise weights to zero?** Symmetry: all neurons in a layer get identical gradients and stay identical.

**He vs Xavier init?** He uses \( \operatorname{Var}(w) = 2/n_{in} \) for ReLU; Xavier \( 2/(n_{in} + n_{out}) \) for tanh/sigmoid. Both keep activation variance stable across layers.

## Optimisation

**SGD vs Adam?** SGD uses one global learning rate (often with momentum); Adam adds per-parameter step sizes from running gradient statistics, plus momentum and bias correction. Adam converges faster with less tuning; well-tuned SGD sometimes generalises slightly better in vision.

**Adam vs AdamW?** AdamW decouples weight decay from the adaptive update, so all weights decay uniformly. L2-in-Adam decays weights with large gradient history less.

**Why learning-rate warmup?** Early on, weights are random and Adam's variance estimates are unreliable; large steps can diverge. Warmup ramps the lr up gradually.

**What does gradient clipping do?** Rescales all gradients when their global norm exceeds a threshold, preventing a single bad batch from blowing up the weights.

**Effect of batch size?** Larger batches give less noisy gradients and better hardware use but need more memory and often a larger learning rate; very large batches can generalise worse. Gradient accumulation emulates large batches.

## Regularisation and normalisation

**How does dropout work at train vs test?** Train: zero activations with probability \( p \) and scale the rest by \( 1/(1-p) \). Test: identity.

**BatchNorm vs LayerNorm?** BatchNorm normalises each feature over the batch and uses running stats at inference; LayerNorm normalises each example over its features and behaves the same at train and test. Transformers use LayerNorm (or RMSNorm) because it is independent of batch size and padding.

**How do you reduce overfitting?** More data or augmentation, weight decay, dropout, early stopping, smaller model, pretrained initialisation. First confirm it is overfitting (train/val gap), not leakage.

## Architectures

**Why CNNs for images?** Locality, weight sharing and translation equivariance: far fewer parameters than fully connected layers and built-in image priors.

**Conv output size?** \( \lfloor (n + 2p - k)/s \rfloor + 1 \). Conv parameters: \( C_{out}(C_{in}k^2 + 1) \).

**Why residual connections?** \( y = x + F(x) \) makes identity mappings easy and gives gradients a direct path (\( \partial y/\partial x = I + \partial F/\partial x \)), allowing very deep networks.

**LSTM vs vanilla RNN?** LSTM's gated, additive cell state lets gradients flow over long spans; vanilla RNN gradients vanish through repeated multiplication.

**Why did transformers replace RNNs?** Parallel computation over all positions during training and direct connections between any two positions.

**What is an embedding layer?** A learned \( (V, d) \) lookup table; equivalent to multiplying a one-hot vector by a weight matrix.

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

## Modern architecture and generalisation

**What is double descent?** Test error vs model size falls, rises near the interpolation threshold (parameters ≈ training examples), then falls again as the model grows. Bigger-than-necessary networks generalise well because SGD finds smooth, low-norm interpolating solutions.

**Pre-norm vs post-norm Transformer?** Post-norm normalises after the residual add (original 2017); pre-norm normalises the branch input and leaves the residual stream untouched, so deep stacks train without careful warmup. Almost all modern LLMs are pre-norm (often with RMSNorm).

**Why is attention a general architecture?** It is a learned, content-dependent mixing of a set of tokens with almost no built-in assumptions; anything you can tokenise (text, image patches, audio frames, actions) fits. The price is \( O(n^2) \) cost in sequence length and a need for lots of data.

**ViT vs CNN?** ViT cuts an image into 16×16 patches and runs a Transformer: weak inductive bias, wins with large data or strong augmentation. ConvNeXt (2022) showed a modernised ResNet matches ViTs when trained with the same recipe, so the recipe mattered as much as attention.

**What makes training efficient?** Keep the GPU busy (parallel data loading, pinned memory), use bf16 mixed precision, trade compute for memory with activation checkpointing, emulate large batches with gradient accumulation, and checkpoint state so preemptions cost minutes, not days.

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

> [!INTERVIEW] When you do not know
> Reason from first principles out loud: "I have not used X, but if it normalises over the batch it will behave differently at batch size 1, so I would check..." Interviewers score reasoning under uncertainty higher than a memorised but shaky answer.

> [!DEEP] Follow-ups that separate strong candidates
> - "Why does Adam need bias correction?" \( m_0 = v_0 = 0 \), so early estimates are biased towards 0 by a factor \( 1 - \beta^t \); dividing by it fixes the first few hundred steps.
> - "Why does BatchNorm help?" Not mainly internal covariate shift: Santurkar et al. (2018) showed it smooths the loss landscape (better-conditioned gradients), allowing larger learning rates.
> - "Is dropout the same as an ensemble?" Approximately: training samples \( 2^n \) thinned sub-networks with shared weights; weight scaling at test time approximates their geometric-mean prediction.
> - "Why is cross-entropy preferred to MSE for classification?" With softmax, the CE gradient w.r.t. logits is \( p - y \), never saturating; MSE through a sigmoid or softmax gets multiplied by \( \sigma'(z) \) and vanishes when the model is confidently wrong.
> - "What is the cost of self-attention?" \( O(n^2 d) \) time and \( O(n^2) \) memory per layer for sequence length \( n \); FlashAttention keeps the time but cuts memory to \( O(n) \) by never materialising the score matrix.

> [!REMEMBER]
> - Answer pattern: definition, mechanism (formula), one number or trade-off, one modern connection.
> - Debugging questions want a procedure: init loss, overfit one batch, gradients, lr sweep, curves.
> - Memory questions want arithmetic: ~16 bytes/param for mixed-precision Adam, plus activations.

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
- Double descent :: Test error falls, peaks near the interpolation threshold (params ≈ examples), then falls again as models grow.
- Pre-norm block :: x + F(Norm(x)): the residual stream is never normalised, so deep Transformers train stably.

# Loss landscapes, generalization and double descent in deep nets
<!-- mins: 20 | tags: deep-learning, generalization, double-descent, loss-landscape, sam -->

> [!TLDR]
> Classical theory says a model with more parameters than training examples should overfit. Deep nets do the opposite: past the point where they can fit the training set exactly, test error often goes **down** again (double descent). The reason is not capacity but which solution training finds: SGD and its implicit biases pick low-norm, "flat" minima that generalise. Knowing this tells you to make models big and control them with data, regularisation and early stopping, not by shrinking them.

> [!DEF] Generalisation
> A model's ability to perform well on new data drawn from the same source as its training data, rather than only on the examples it was trained on; usually measured as error on a held-out set.

> [!DEF] Double descent
> The pattern in which test error, plotted against model size (or training time), first falls, then rises to a peak where the model can only just fit the training data exactly, then falls again as the model keeps growing, often below the earlier minimum.

> [!DEF] Interpolation threshold
> The model size at which a model first becomes able to fit its training data exactly (zero training error); roughly where the number of parameters equals the number of training examples, and where the double-descent peak sits.

> [!DEF] Implicit regularisation
> A preference for simple solutions that comes from the training procedure itself (the optimiser, its noise, its starting point, when you stop) rather than from an explicit penalty term in the loss.
> *Example:* gradient descent from zero on an under-determined least-squares problem returns the smallest-norm exact fit.

## The problem

> [!DEF] Bias–variance trade-off
> The classical view that test error combines bias (error from a model too simple to capture the pattern) and variance (error from a model so flexible it chases noise in its particular training sample), so increasing model size lowers one while raising the other.

The textbook bias–variance picture says: as model size grows, training error falls, test error first falls then rises (overfitting), so pick a medium-sized model. Modern networks often have far more parameters than training examples (sometimes by orders of magnitude) and still generalise.

Zhang et al. (2017, "Understanding deep learning requires rethinking generalization") made the puzzle sharp: a standard CNN that reaches good test accuracy on CIFAR-10 can also reach **100% training accuracy on randomly shuffled labels**. Same architecture, same optimizer. So "the model is too small to memorise" cannot be why it generalises on real labels.

> [!ANALOGY]
> A student who could memorise every past exam answer, but whose study habits (the optimizer) make them learn the simplest explanation that fits. Capacity says what they *could* do; the learning process decides what they *actually* do. Generalisation lives in the second.

## The intuition: the second descent

```diagram
{"type":"plot","title":"Double descent: test error vs model size","x":[0,3],"y":[0,1],"xlabel":"parameters / training examples","ylabel":"error",
 "series":[{"label":"test","fn":"0.25 + 0.5*exp(-4*x) + 0.06/(abs(x-1)+0.12)"},{"label":"train","fn":"x < 1 ? 0.55*(1-x)^2 : 0","style":"dashed"}],
 "marks":[{"x":1,"label":"interpolation threshold"}],
 "caption":"Left of the peak: the classical U-curve. At the threshold the model can just barely fit the data and must contort to do it. Far right: many perfect fits exist and training picks a smooth one."}
```

Belkin et al. (2019) named the curve; Nakkiran et al. (2019, "Deep Double Descent") showed it in ResNets and Transformers, as a function of model size **and** of training epochs. It is strongest with label noise and without regularisation; good weight decay and early stopping can flatten the peak almost entirely.

> [!KEY]
> At the **interpolation threshold** there is essentially one way to fit the training data exactly, and it is usually wild (huge weights). With many more parameters there are infinitely many exact fits, and gradient descent picks one of the smallest and smoothest. Over-parameterisation plus a biased optimizer = generalisation.

## How it works: implicit regularisation

The simplest place to see the mechanism is least squares with more parameters than examples.

> [!MATH] Gradient descent finds the minimum-norm solution
> Let \( F \in \mathbb{R}^{n \times p} \) be features with \( p > n \) and \( F \) of full row rank, and minimise \( \frac{1}{2}\lVert F\beta - y \rVert^2 \) by gradient descent from \( \beta_0 = 0 \). Every gradient \( F^\top(F\beta - y) \) lies in the row space of \( F \), so \( \beta_t \) never leaves it. The only exact fit in the row space is
> $$
> \beta^\star = F^\top (F F^\top)^{-1} y = F^{+} y = \arg\min_{\beta:\,F\beta = y} \lVert \beta \rVert_2
> $$
> So gradient descent, with no explicit penalty, returns the **minimum-norm interpolator**. As \( p \) grows past \( n \), that minimum norm shrinks (more directions to share the work), and smaller-norm solutions are smoother functions. At \( p \approx n \), \( FF^\top \) is nearly singular and \( \lVert \beta^\star \rVert \) blows up: the peak.

For deep nets the bias is not exactly "minimum norm", but similar effects are well documented:

- **SGD noise.** The gradient noise scale grows with \( \eta / B \) (learning rate over batch size). Noisier training escapes narrow valleys and settles in wide ones (Smith and Le, 2018; Keskar et al., 2017 showed very large batches find sharper minima and generalise worse).
- **Early stopping** limits how far weights travel from a small initialisation: roughly an L2 penalty.
- **Architecture and initialisation** bias towards simple functions: small random nets already compute low-frequency, smooth functions ("spectral bias").

## Loss landscapes: sharp and flat minima

> [!DEF] Flat minimum
> A low point of the loss surface that sits in a wide basin, so the loss stays low when the weights are nudged in any direction; a sharp minimum is a narrow pit where small nudges raise the loss steeply.

```diagram
{"type":"plot","title":"Flat vs sharp minimum under a train/test shift","x":[-3,3],"y":[0,1.1],"xlabel":"weights (1-D slice)","ylabel":"loss",
 "series":[{"label":"train loss","fn":"1 - 0.8*exp(-((x+1.5)^2)/0.8) - 0.85*exp(-((x-1.5)^2)/0.03)"},
 {"label":"test loss (shifted)","fn":"1 - 0.8*exp(-((x+1.25)^2)/0.8) - 0.85*exp(-((x-1.75)^2)/0.03)","style":"dashed"}],
 "marks":[{"x":-1.5,"label":"flat"},{"x":1.5,"label":"sharp"}],
 "caption":"The sharp minimum has slightly lower training loss, but a small shift between train and test turns it into a high test loss. The flat minimum barely moves."}
```

The test loss surface is a slightly shifted copy of the training one (different sample). A minimum in a wide, flat valley stays low under that shift; a narrow one does not. Flatness also means the weights can be perturbed or quantised without damage, and it corresponds to a shorter description of the weights (minimum description length, PAC-Bayes bounds).

> [!PITFALL] Flatness is not the whole story
> Dinh et al. (2017) showed that for ReLU nets you can rescale layer weights (multiply one layer by \( \alpha \), divide the next by \( \alpha \)) to make any minimum arbitrarily sharp without changing the function. So raw sharpness measures are parameterisation-dependent; useful ones normalise for scale (e.g. relative or adaptive sharpness).

## Worked example: double descent in 15 lines

Random ReLU features (a 2-layer net whose first layer is frozen) fit with the minimum-norm least-squares solution: \( n = 100 \) training points, input dimension 20, noisy targets. Vary the number of features \( p \).

| features \( p \) | train MSE | test MSE | ‖β‖ |
|---|---|---|---|
| 10 | 0.556 | 0.709 | 1.3 |
| 50 | 0.061 | **0.304** | 2.0 |
| 95 | 0.004 | 2.738 | 6.2 |
| 100 (= n) | 0.000 | **16.0** | 14.1 |
| 120 | 0.000 | 0.623 | 2.6 |
| 500 | 0.000 | 0.123 | 0.7 |
| 2000 | 0.000 | **0.103** | 0.3 |

Read the table: the classical best is 0.304 at \( p = 50 \). At \( p = n \) the test error explodes 50×, exactly where the weight norm peaks. At \( p = 2000 \), with zero training error, test error is 3× better than the classical optimum, and the norm is the smallest of all.

> [!TRY] Reproduce the table
> ```python
> import numpy as np
> rng = np.random.default_rng(0)
> n, d, n_test = 100, 20, 2000
> w_true = rng.normal(size=d) / np.sqrt(d)
> X = rng.normal(size=(n, d)); Xt = rng.normal(size=(n_test, d))      # (n, d), (n_test, d)
> y = X @ w_true + 0.3 * rng.normal(size=n); yt = Xt @ w_true         # noisy train, clean test
> W = rng.normal(size=(d, 2000)) / np.sqrt(d)                         # frozen random first layer
> for p in [10, 50, 80, 95, 100, 105, 120, 200, 500, 2000]:
>     F, Ft = np.maximum(X @ W[:, :p], 0), np.maximum(Xt @ W[:, :p], 0)  # (n, p) ReLU features
>     beta = np.linalg.pinv(F) @ y          # least squares if p < n, minimum-norm fit if p > n
>     print(p, round(np.mean((F @ beta - y) ** 2), 3), round(np.mean((Ft @ beta - yt) ** 2), 3),
>           round(np.linalg.norm(beta), 1))
> ```
> Then add ridge regularisation (`beta = np.linalg.solve(F.T @ F + lam * np.eye(p), F.T @ y)` with `lam = 1.0`) and watch the peak flatten: explicit regularisation removes double descent.

## In code: sharpness-aware minimisation (SAM)

> [!DEF] Sharpness-aware minimisation (SAM)
> An optimisation method (Foret et al., 2021) that seeks flat minima by minimising the worst loss within a small radius of the current weights: each step first moves the weights slightly uphill, takes the gradient there, and applies that gradient to the original weights.

If flat minima generalise, optimise for flatness directly. SAM (Foret et al., 2021) minimises the worst loss in a small ball around the weights:

$$
\min_w \; \max_{\lVert \epsilon \rVert_2 \le \rho} \mathcal{L}(w + \epsilon), \qquad \hat{\epsilon} = \rho\,\frac{\nabla \mathcal{L}(w)}{\lVert \nabla \mathcal{L}(w) \rVert_2}
$$

\( \rho \) is the neighbourhood radius (typically 0.05). The inner max is approximated by one gradient step uphill; the update then uses the gradient measured at that worst nearby point.

```diagram
{"type":"flow","title":"One SAM step","gap":[180,80],"nodes":[
 {"id":"w","label":"weights w","kind":"tensor","col":0,"row":0},
 {"id":"g","label":"g = ∇L(w)","sub":"forward + backward 1","col":1,"row":0},
 {"id":"e","label":"ε = ρ·g / ‖g‖","sub":"step uphill","col":2,"row":0},
 {"id":"wp","label":"w + ε","sub":"worst nearby point","kind":"tensor","col":2,"row":1},
 {"id":"gs","label":"g_SAM = ∇L(w + ε)","sub":"forward + backward 2","col":1,"row":1,"hl":true},
 {"id":"up","label":"w ← w − η·g_SAM","sub":"update the ORIGINAL w","col":0,"row":1}],
 "edges":[{"from":"w","to":"g"},{"from":"g","to":"e"},{"from":"e","to":"wp","label":"add to w"},
 {"from":"wp","to":"gs"},{"from":"gs","to":"up"}],
 "caption":"Two forward/backward passes per step (about 2× cost). The gradient is taken at the perturbed point but applied at w."}
```

```python
import torch

def sam_step(model, loss_fn, x, y, opt, rho=0.05):
    loss = loss_fn(model(x), y)
    opt.zero_grad(); loss.backward()                              # 1. g at w
    params = [p for p in model.parameters() if p.grad is not None]
    norm = torch.norm(torch.stack([p.grad.norm() for p in params]))  # global grad norm
    with torch.no_grad():
        eps = [rho * p.grad / (norm + 1e-12) for p in params]
        for p, e in zip(params, eps):
            p.add_(e)                                             # 2. climb to w + eps
    opt.zero_grad(); loss_fn(model(x), y).backward()              # 3. g at w + eps
    with torch.no_grad():
        for p, e in zip(params, eps):
            p.sub_(e)                                             # 4. return to w
    opt.step()                                                    # 5. step with the SAM gradient
    return loss.item()
```

SAM typically adds 0.5–1.5 points of accuracy on image benchmarks at 2× compute; cheaper variants reuse the perturbation for several steps.

## Pitfalls

> [!PITFALL]
> - Shrinking a model to "avoid overfitting" and landing near the interpolation threshold: worst of both worlds. Prefer a larger model with weight decay, augmentation and early stopping.
> - Reading one training run's val curve as proof of overfitting: epoch-wise double descent means val loss can rise and then fall again later in training, especially with noisy labels.
> - Comparing sharpness numbers across architectures or parameterisations: they are not invariant to weight rescaling.
> - Expecting double descent to show up in your plots: with tuned regularisation the peak is usually invisible. It is an explanation, not a tuning knob.

> [!DEEP] The modern theory of generalisation, in brief
> **Benign overfitting.** Bartlett, Long, Lugosi and Tsigler (2020) characterised when the minimum-norm interpolator of noisy linear regression still has near-optimal test error: the data covariance must have many small, roughly equal "junk" directions that absorb the noise harmlessly while a few large directions carry the signal. Deep nets in the "lazy" (neural tangent kernel) regime behave like such kernel interpolators.
>
> **Lazy vs feature learning.** In the NTK limit (Jacot et al., 2018) infinitely wide nets barely move their weights and behave like a fixed kernel machine. Real networks generalise better than their NTK because they **learn features**; parameterisations such as μP (Yang and Hu, 2021) keep feature learning alive as width grows and make hyperparameters transfer across sizes.
>
> **Mode connectivity.** Independently trained solutions are connected by simple low-loss curves (Garipov et al., 2018; Draxler et al., 2018), and after fine-tuning from a shared pretrained model, often by a straight line ("linear mode connectivity", Frankle et al., 2020). This is why weight averaging works: SWA (Izmailov et al., 2018) averages weights along the tail of training and lands in flatter regions; model soups (Wortsman et al., 2022) average fine-tuned models.
>
> **Edge of stability.** With full-batch GD at learning rate \( \eta \), the top Hessian eigenvalue rises until it hovers at \( 2/\eta \) and training continues non-monotonically there (Cohen et al., 2021). The learning rate literally caps the sharpness the optimizer can tolerate: one concrete mechanism behind "large lr → flatter minima".
>
> **Grokking.** On small algorithmic datasets, networks can memorise quickly and then, thousands of steps later with weight decay, suddenly generalise (Power et al., 2022). Mechanistic analyses show a slow shift from a memorising circuit to a compact, general one, driven by weight decay preferring the lower-norm solution.
>
> **Scaling laws.** In the large-data regime, test loss falls as a smooth power law in parameters \( N \), data \( D \) and compute (Kaplan et al., 2020); Chinchilla (Hoffmann et al., 2022) showed compute-optimal training uses about 20 tokens per parameter. Double descent peaks disappear when data and model grow together: the practical regime for foundation models.

### Interview angle

"Why don't huge neural networks overfit?" and "What is double descent?" are now common in research-flavoured interviews. Answer with the mechanism (implicit bias towards low-norm/flat solutions), the evidence (random-label experiments, double-descent curves) and the practical consequence (scale up, regularise, early-stop).

> [!INTERVIEW]
> A crisp answer: "Parameter count is a poor proxy for complexity; the same net can memorise random labels. Generalisation comes from which interpolating solution the optimizer selects. For linear models, GD from zero gives the minimum-norm fit, and its norm peaks exactly at \( p = n \): the double-descent spike. Past it, more parameters mean smaller-norm fits and better test error." Mention SAM or SWA as practical tools that exploit flatness.

> [!REMEMBER]
> - Test error vs size can fall, spike at the interpolation threshold (params ≈ examples), then fall again.
> - Generalisation comes from implicit bias: GD → minimum-norm solutions; SGD noise and large lr → flatter minima.
> - Practical rule: big model + weight decay + augmentation + early stopping beats a "right-sized" small model.

### Check yourself
- What did Zhang et al. (2017) show with random labels? :: The same network can fit random labels perfectly, so model capacity alone cannot explain why it generalises on real labels.
- Where is the interpolation threshold and what happens there? :: Where parameters ≈ training examples; the model barely fits the data, weights become huge and test error spikes.
- What solution does gradient descent from zero find for over-parameterised least squares? :: The minimum-norm interpolator \( F^{+}y \).
- Why might flat minima generalise better? :: The test loss surface is a shifted copy of the training one; a wide valley stays low under the shift while a narrow one does not.
- What does SAM optimise? :: The worst-case loss in a ball of radius ρ around the weights, using the gradient at w + ρ g/‖g‖.

### Flashcards
- Double descent :: Test error falls, peaks at the interpolation threshold (params ≈ examples), then falls again as models grow.
- Interpolation threshold :: Smallest model size that can fit the training data exactly; maximal weight norm and test error.
- Implicit regularisation :: Bias of the training algorithm (GD, SGD noise, early stopping) towards simple, low-norm solutions without an explicit penalty.
- Minimum-norm interpolator :: \( \beta = F^{+}y \): the exact fit with smallest ‖β‖; what GD from zero converges to.
- Sharp vs flat minima :: Flat minima keep low loss under weight or data perturbation and tend to generalise better (scale caveat: Dinh et al., 2017).
- SAM :: Sharpness-aware minimisation: perturb weights uphill by ρ g/‖g‖, take the gradient there, apply it at w; ~2× cost.
- Grokking :: Late, sudden generalisation long after memorisation, driven by weight decay favouring a compact solution.
- Edge of stability :: Under GD the top Hessian eigenvalue settles near 2/η, so the learning rate caps sharpness.

# Normalization and residual connections: why deep nets train at all
<!-- mins: 20 | tags: deep-learning, normalization, layernorm, rmsnorm, residual, pre-norm -->

> [!TLDR]
> A deep net is a long product of layers, so signals and gradients shrink or blow up exponentially with depth unless every layer preserves scale. Residual connections give an identity path so the signal is a **sum** of layer contributions instead of a product; normalization keeps each layer's input at unit scale. Together (the pre-norm residual block) they are why 100-layer ResNets and 100-layer Transformers train with a standard learning rate.

> [!DEF] Normalization layer
> A layer that rescales its input activations to zero mean and unit variance (or unit root-mean-square) using statistics computed over some chosen set of numbers, then applies a learned scale and shift; variants differ only in which numbers they average over.
> *Example:* BatchNorm, LayerNorm, GroupNorm, RMSNorm.

> [!DEF] Pre-norm
> A residual-block layout, \( x + F(\operatorname{Norm}(x)) \), in which the normalization is applied only to the input of each branch, leaving the main path from block to block (the residual stream) untouched; the default in GPT-2 onwards, ViT and LLaMA.

> [!DEF] Post-norm
> The original Transformer's residual-block layout, \( \operatorname{Norm}(x + F(x)) \), which normalises after the residual addition, so the main path is re-normalised in every block; it trains less stably when deep and usually needs learning-rate warmup.

> [!DEF] Residual stream
> In a network built from residual blocks, the running vector that flows from input to output and that every block reads from and adds its update into; in a Transformer it has one vector per token of the model's width.

## The problem

Stack 50 layers. If each layer multiplies the activation scale by 0.8, the output is \( 0.8^{50} \approx 1.4 \times 10^{-5} \) of the input; at 1.2 it is \( 9{,}100\times \) larger. Backprop multiplies by the same kind of factors, so gradients vanish or explode too. Careful initialisation (He, Xavier) makes the factor about 1 **at step 0**, but training changes the weights, and the balance does not last.

Two architectural ideas fixed this for good: **residual connections** (He et al., 2015) and **normalization layers** (BatchNorm, Ioffe and Szegedy, 2015; LayerNorm, Ba et al., 2016).

> [!ANALOGY]
> A 50-person relay where each runner must re-carry the whole message drifts badly. Residuals give everyone a shared notebook (the residual stream) they only append to; normalization is each runner re-reading the notebook at a standard font size before writing, so nobody's handwriting swamps the page.

## The intuition: depth as sum, not product

```diagram
{"type":"plot","title":"Activation scale vs depth (fitted to measurements, 256-wide ReLU MLP)","x":[0,50],"y":[0,7],"xlabel":"layer","ylabel":"activation std",
 "series":[{"label":"plain, weights 0.8× He","fn":"0.8^x"},
 {"label":"residual, no norm","fn":"min(1.57^x, 8)"},
 {"label":"pre-norm residual","fn":"sqrt(1 + 0.7*x)","style":"dashed"},
 {"label":"pre-norm, branch × 1/√L","fn":"sqrt(1 + 0.7*x/50)"}],
 "caption":"Plain stacks decay or explode exponentially. Unnormalised residuals explode too. Pre-norm grows only like √depth, and scaling each branch by 1/√L keeps it near 1."}
```

The curves come from the experiment in the Try-it below. Read them as three regimes: exponential (plain, or residual without control), polynomial \( \sqrt{L} \) (pre-norm), and flat (pre-norm plus branch scaling).

> [!KEY]
> A residual block computes \( x_{l+1} = x_l + F_l(x_l) \), so the output of the whole network is \( x_0 + \sum_l F_l(\cdot) \): a sum of contributions with an untouched identity path. Normalising the **input** of each \( F_l \) keeps every contribution the same size no matter how big the running sum gets.

## How it works

> [!DEF] Jacobian
> For a function that maps a vector to a vector, the matrix of all its first partial derivatives: entry \( (i, j) \) says how much output \( i \) changes per unit change of input \( j \). It is the multi-dimensional version of a derivative.

**Residual connections.** The Jacobian of a residual block is \( I + \partial F_l / \partial x_l \). Through \( L \) blocks the gradient picks up \( \prod_l (I + J_l) \), whose expansion always contains the identity term: the loss gradient reaches the first layer directly (see the CNN lesson's MATH box). Plain stacks have only \( \prod_l J_l \).

> [!DEF] Group normalization (GroupNorm)
> A normalization layer for images that splits each example's channels into groups and normalises within each group over its channels and spatial positions, so it never mixes examples and works at any batch size.

**Normalization layers** rescale activations to zero mean and unit variance, then apply a learned scale \( \gamma \) and shift \( \beta \). They differ in **which numbers** they average over:

```diagram
{"type":"matrix","title":"Which axes each norm averages over, for (N, C, H, W)","rows":["BatchNorm","LayerNorm","InstanceNorm","GroupNorm"],"cols":["N","C","H, W"],
 "values":[["✓","·","✓"],["·","✓","✓"],["·","·","✓"],["·","groups","✓"]],"hl":[[0,0]],
 "caption":"✓ = averaged together, · = kept separate. Only BatchNorm mixes examples (N), which is why it behaves differently at train and test time. In Transformers, LayerNorm and RMSNorm normalise each token over its C features."}
```

$$
\operatorname{LayerNorm}(x) = \gamma \odot \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}} + \beta, \qquad \operatorname{RMSNorm}(x) = \gamma \odot \frac{x}{\sqrt{\tfrac{1}{d}\sum_{i} x_i^2 + \epsilon}}
$$

\( \mu \) and \( \sigma^2 \) are the mean and variance of the \( d \) features of one token (or one example), \( \epsilon \approx 10^{-5} \) avoids division by zero, and \( \gamma, \beta \) are learned per feature. RMSNorm (Zhang and Sennrich, 2019) drops the mean subtraction and \( \beta \): cheaper, and works as well in Transformers; LLaMA, Mistral and most recent LLMs use it.

> [!MATH] Why pre-norm grows like \( \sqrt{L} \) and what fixes it
> Pre-norm block: \( x_{l+1} = x_l + F_l(\operatorname{Norm}(x_l)) \). The input to \( F_l \) has unit scale regardless of \( x_l \), so \( F_l \)'s output has some fixed variance \( c \), roughly uncorrelated with \( x_l \). Then
> $$
> \operatorname{Var}(x_{l+1}) \approx \operatorname{Var}(x_l) + c \quad\Rightarrow\quad \operatorname{Var}(x_L) \approx \operatorname{Var}(x_0) + cL
> $$
> Linear growth in variance, \( \sqrt{L} \) in std: harmless. Without the norm, \( F_l \)'s output scales with its input, \( \operatorname{Var}(x_{l+1}) \approx (1 + a)\operatorname{Var}(x_l) \), which is exponential. Multiplying each branch by \( 1/\sqrt{L} \) (GPT-2 scales the output projections' init by \( 1/\sqrt{2L} \)) makes the total added variance \( c \), independent of depth.

## Pre-norm vs post-norm

```diagram
{"type":"compare","title":"Where the norm goes in a residual block","cols":[
 {"title":"Post-norm (2017 Transformer, BERT)","points":["x = Norm(x + F(x))","Residual stream is re-normalised every block","Gradient to early layers shrinks with depth","Needs learning-rate warmup; unstable when deep"],"verdict":"Slightly better when it trains"},
 {"title":"Pre-norm (GPT-2 onwards, ViT, LLaMA)","points":["x = x + F(Norm(x))","Identity path never touched","Well-behaved gradients at any depth","Add a final Norm before the output head"],"verdict":"Default for deep models","hl":true}]}
```

```diagram
{"type":"flow","title":"Pre-norm Transformer block","gap":[160,80],"nodes":[
 {"id":"x","label":"x","sub":"(B, T, C)","kind":"tensor","col":0,"row":0},
 {"id":"n1","label":"RMSNorm","col":1,"row":0},
 {"id":"att","label":"Attention","col":2,"row":0},
 {"id":"a1","label":"+","kind":"op","col":2,"row":1,"hl":true},
 {"id":"n2","label":"RMSNorm","col":1,"row":1},
 {"id":"mlp","label":"MLP","col":0,"row":1},
 {"id":"a2","label":"+","kind":"op","col":0,"row":2,"hl":true},
 {"id":"y","label":"x'","sub":"(B, T, C)","kind":"tensor","col":1,"row":2}],
 "edges":[{"from":"x","to":"n1"},{"from":"n1","to":"att"},{"from":"att","to":"a1"},{"from":"x","to":"a1","label":"identity","style":"dashed"},
 {"from":"a1","to":"n2"},{"from":"n2","to":"mlp"},{"from":"mlp","to":"a2"},{"from":"a1","to":"a2","label":"identity","style":"dashed"},{"from":"a2","to":"y"}],
 "caption":"Norms sit only on the branches. The dashed residual stream runs from input to output with nothing but additions on it."}
```

## Worked example: LayerNorm and RMSNorm by hand

One token with features \( x = [1, 2, 3, 6] \), \( \gamma = 1 \), \( \beta = 0 \), \( \epsilon = 0 \):

$$
\begin{aligned}
\mu &= (1 + 2 + 3 + 6)/4 = 3, \qquad \sigma^2 = (4 + 1 + 0 + 9)/4 = 3.5, \qquad \sigma = 1.871\\
\operatorname{LayerNorm}(x) &= [-2, -1, 0, 3]/1.871 = [-1.069,\ -0.535,\ 0,\ 1.604]\\
\text{rms} &= \sqrt{(1 + 4 + 9 + 36)/4} = \sqrt{12.5} = 3.536\\
\operatorname{RMSNorm}(x) &= [1, 2, 3, 6]/3.536 = [0.283,\ 0.566,\ 0.849,\ 1.697]
\end{aligned}
$$

LayerNorm output has mean 0 and variance 1; RMSNorm keeps the sign pattern and mean offset but fixes the root-mean-square to 1. Both are invariant to rescaling \( x \): \( 10x \) gives the same output, which is exactly the property that stops scale from compounding through depth.

## In code

```python
import torch
import torch.nn as nn

class RMSNorm(nn.Module):
    def __init__(self, d, eps=1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(d))              # gamma, one per feature
    def forward(self, x):                                      # x: (B, T, C)
        rms = x.pow(2).mean(-1, keepdim=True).add(self.eps).rsqrt()   # (B, T, 1) = 1/rms
        return x * rms * self.weight                           # normalise over C only

class PreNormBlock(nn.Module):
    def __init__(self, d, mixer, mlp):
        super().__init__()
        self.n1, self.n2 = RMSNorm(d), RMSNorm(d)
        self.mixer, self.mlp = mixer, mlp                      # e.g. attention and a 4x MLP
    def forward(self, x):                                      # (B, T, C) -> (B, T, C)
        x = x + self.mixer(self.n1(x))                         # residual stream untouched
        x = x + self.mlp(self.n2(x))
        return x

x = torch.tensor([[1., 2., 3., 6.]])
print(nn.LayerNorm(4, eps=0.0, elementwise_affine=False)(x))   # [-1.069, -0.535, 0, 1.604]
print(RMSNorm(4, eps=0.0)(x))                                   # [0.283, 0.566, 0.849, 1.697]
```

> [!TRY] Measure signal propagation through 50 layers
> ```python
> import torch, torch.nn as nn, math
> L, D, B = 50, 256, 512
> def run(kind):
>     torch.manual_seed(0)
>     lins = [nn.Linear(D, D) for _ in range(L)]
>     for l in lins: nn.init.kaiming_normal_(l.weight, nonlinearity="relu"); nn.init.zeros_(l.bias)
>     norms = [nn.LayerNorm(D) for _ in range(L)]
>     h = torch.randn(B, D)                                     # (B, D) unit-variance input
>     for l, n in zip(lins, norms):
>         if kind == "plain 0.8x":   h = torch.relu(0.8 * l(h))
>         elif kind == "residual":   h = h + torch.relu(l(h))
>         elif kind == "pre-norm":   h = h + torch.relu(l(n(h)))
>         else:                      h = h + torch.relu(l(n(h))) / math.sqrt(L)
>     print(f"{kind:18s} std after {L} layers: {h.std().item():.3g}")
> for k in ["plain 0.8x", "residual", "pre-norm", "pre-norm / sqrt(L)"]: run(k)
> ```
> Expect about \( 1.6 \times 10^{-5} \), \( 2 \times 10^{11} \), 5.9 and 1.3. Then backprop `h.pow(2).mean()` and compare the first and last layers' gradient norms in each setting.

## Pitfalls

> [!PITFALL]
> - BatchNorm with tiny batches (detection, segmentation, per-GPU batch 2): noisy statistics. Use GroupNorm, SyncBatchNorm or frozen BN.
> - Evaluating a BatchNorm model in train mode (or training in eval mode): different statistics, silently wrong numbers.
> - Forgetting the final norm after the last pre-norm block: the residual stream has grown like \( \sqrt{L} \) and the output head sees unnormalised inputs.
> - Applying weight decay to norm gains \( \gamma \): pulls them towards 0 and fights the normalisation; most recipes exclude them.
> - Assuming LayerNorm makes initialisation irrelevant: the branch output scale still sets how fast the residual stream grows.

> [!DEEP] What normalization and residual experts know
> **Why post-norm needs warmup.** Xiong et al. (2020, "On Layer Normalization in the Transformer Architecture") showed that at initialisation post-LN Transformers have large gradients near the output that a big learning rate turns into divergence; pre-LN gradients are well-scaled, so warmup becomes optional. Post-LN can reach slightly better final quality, which motivated hybrids: DeepNorm (Wang et al., 2022) uses post-norm with an up-weighted residual \( \operatorname{LN}(\alpha x + F(x)) \) and down-scaled init, training 1,000-layer Transformers.
>
> **Normalization-free training.** Fixup (Zhang et al., 2019), SkipInit (De and Smith, 2020) and ReZero (Bachlechner et al., 2020) remove norms by initialising each residual branch to contribute zero (\( x + \alpha F(x) \) with \( \alpha = 0 \)): every block starts as the identity. NFNets (Brock et al., 2021) reached state-of-the-art ImageNet accuracy without BatchNorm using scaled weight standardisation and adaptive gradient clipping. LayerScale (CaiT, Touvron et al., 2021) multiplies each branch by a learned per-channel vector initialised near \( 10^{-5}\text{–}10^{-1} \); ConvNeXt uses it too.
>
> **What BatchNorm actually does.** The original "internal covariate shift" story did not survive testing: Santurkar et al. (2018) showed BN improves the smoothness (Lipschitzness) of the loss and gradients, which allows larger learning rates. BN also has a regularising effect from batch noise and makes the weights scale-invariant, so weight decay effectively raises the learning rate over training.
>
> **The residual stream view.** In Transformers, think of \( x \) as a shared communication channel of width \( C \): each attention or MLP block reads from it (through a norm) and writes an update into it (Elhage et al., 2021). This picture underlies mechanistic interpretability and explains why removing single middle layers often barely hurts (they write small updates).
>
> **Modern quirks.** Pre-norm LLMs develop a few "massive activations", individual residual-stream features thousands of times larger than the rest, acting like fixed biases (Sun et al., 2024); they matter for quantisation. QK-norm (normalising queries and keys before the dot product) prevents attention-logit growth and is common in large and multimodal models. Zhu et al. (2025, "Transformers without Normalization") replaced LayerNorm with Dynamic Tanh, \( \gamma \tanh(\alpha x) + \beta \), matching normalised Transformers on many tasks: evidence that a squashing nonlinearity is a large part of what norms provide.

### Interview angle

"Why do residual connections help?", "BatchNorm vs LayerNorm?", "Why pre-norm?" and "What is RMSNorm?" are standard for any role touching Transformers. Back every answer with the scale argument: products explode or vanish, sums with normalised inputs grow gently.

> [!INTERVIEW]
> One paragraph that covers it: "Depth multiplies Jacobians, so scale drifts exponentially. Residuals turn the network into a sum with an identity path, so gradients reach early layers. Normalising each branch's input makes every branch contribution unit-scale; in pre-norm the residual stream then grows only like \( \sqrt{L} \), and scaling branch init by \( 1/\sqrt{2L} \) removes even that. LayerNorm or RMSNorm per token, because BatchNorm couples examples and breaks with batch size 1 at inference."

> [!REMEMBER]
> - Residual: \( x + F(x) \), Jacobian \( I + J \): the identity path keeps gradients alive at any depth.
> - BatchNorm averages over the batch (train/test differ); LayerNorm and RMSNorm work per token (Transformers use them).
> - Pre-norm \( x + F(\operatorname{Norm}(x)) \) plus a final norm is the default deep-model block; post-norm needs warmup.

### Check yourself
- Why does a 50-layer plain network with a per-layer scale factor of 0.8 fail? :: The signal and gradient scale like \( 0.8^{50} \approx 10^{-5} \): they vanish.
- Which axes does BatchNorm average over for (N, C, H, W), and why does that matter at inference? :: N, H and W per channel; it mixes examples, so inference must use running statistics, which differ from batch statistics.
- Compute RMSNorm of [1, 2, 3, 6] with γ = 1. :: rms = √12.5 ≈ 3.536, output ≈ [0.283, 0.566, 0.849, 1.697].
- In a pre-norm residual stack, how does the activation scale grow with depth and why? :: Like √L: each branch adds a fixed-variance update because its input is normalised, so variances add linearly.
- Why do post-norm Transformers need learning-rate warmup? :: At init their output-side gradients are large; a big learning rate early on diverges. Pre-norm gradients are well-scaled.

### Flashcards
- Residual block Jacobian :: \( I + \partial F/\partial x \): an identity path for gradients through any depth.
- LayerNorm :: Normalise each example/token over its features to mean 0, var 1, then scale γ and shift β; same at train and test.
- RMSNorm :: x / rms(x) · γ: no mean subtraction or β; cheaper; used by LLaMA-style LLMs.
- BatchNorm :: Normalise each channel over the batch (and space); running stats at inference; breaks with tiny batches.
- GroupNorm :: Normalise over groups of channels per example; batch-size independent; common in detection.
- Pre-norm vs post-norm :: Pre: x + F(Norm(x)), stable at depth. Post: Norm(x + F(x)), original Transformer, needs warmup.
- Branch scaling 1/√(2L) :: GPT-2-style init of residual output projections so the stream variance does not grow with depth.
- ReZero / SkipInit :: x + αF(x) with α = 0 at init: every block starts as identity; enables training without norms.

# Attention and the Transformer as a general architecture (bridge to GenAI)
<!-- mins: 22 | tags: deep-learning, attention, transformer, self-attention, architecture -->

> [!TLDR]
> Self-attention lets every token in a set read from every other token with weights computed from the data itself. A Transformer stacks pre-norm residual blocks of "attention (tokens talk) + MLP (each token thinks)". Because it assumes almost nothing about structure beyond what positional information you give it, the same block handles text, image patches, audio, actions and proteins: turn the input into tokens and it works. This lesson builds the block from parts you already know and hands off to the GenAI track.

> [!DEF] Transformer
> A neural-network architecture (Vaswani et al., 2017) built from a stack of identical blocks, each combining self-attention, through which tokens exchange information, with a small MLP applied to each token separately, wrapped in residual connections and normalization. It has no recurrence, so all positions are processed in parallel.

> [!DEF] Multi-head attention
> Running several attention operations (heads) side by side on smaller slices of the model width, each with its own learned query, key and value projections, then concatenating their outputs and mixing them with one more linear layer, so different heads can track different relationships.

> [!DEF] Causal mask
> A mask applied to attention scores before the softmax that blocks every position from attending to later positions, so a model trained to predict the next token cannot peek at it.
> *Example:* token 3 may attend to tokens 1, 2 and 3 but not 4.

> [!DEF] Positional encoding
> Information about each token's position in the sequence, injected into a Transformer (as added vectors or as a rotation of queries and keys), because attention by itself ignores order.
> *Example:* learned position vectors in GPT-2; rotary embeddings (RoPE) in LLaMA.

## The problem

Each architecture so far hard-codes an assumption about its input. CNNs assume locality on a grid. RNNs assume a strict left-to-right order and squeeze the past into one vector. Seq2seq attention fixed the bottleneck but kept the slow recurrence.

What we want: a layer that (1) lets any element use information from any other in one step, (2) decides **from the content** which elements matter, (3) runs all positions in parallel on a GPU, and (4) works for any data you can cut into a sequence of vectors.

> [!ANALOGY]
> A meeting where everyone can hear everyone. Each person writes a question on a card (query), wears a name tag describing what they know (key), and holds notes they can share (value). Everyone compares their question with every name tag, listens mostly to the best matches, and updates their own notes. Then each person goes away and thinks alone for a bit (the MLP). Repeat for each layer.

## The intuition: one recipe, many modalities

```diagram
{"type":"flow","title":"The Transformer as a general recipe","gap":[168,82],"nodes":[
 {"id":"t","label":"text","sub":"subword tokens","kind":"tensor","col":0,"row":0},
 {"id":"i","label":"image","sub":"16×16 patches","kind":"tensor","col":0,"row":1},
 {"id":"a","label":"audio","sub":"spectrogram frames","kind":"tensor","col":0,"row":2},
 {"id":"e","label":"embed + position","sub":"→ (B, T, C)","col":1,"row":1},
 {"id":"b","label":"N × Transformer block","sub":"attention + MLP","col":2,"row":1,"hl":true},
 {"id":"h","label":"task head","sub":"linear layer","col":2,"row":2},
 {"id":"o","label":"outputs","sub":"next token · class · transcript","kind":"tensor","col":1,"row":2}],
 "edges":[{"from":"t","to":"e"},{"from":"i","to":"e"},{"from":"a","to":"e"},{"from":"e","to":"b"},{"from":"b","to":"h"},{"from":"h","to":"o"}],
 "caption":"Only the tokeniser and the head change between GPT, ViT and Whisper-style models; the middle is the same block."}
```

> [!KEY]
> A Transformer is a **set processor with positions added**. Attention mixes information across tokens using content-based weights; the MLP transforms each token independently; residuals and norms let you stack dozens of these.

## How it works

**Self-attention.** Start from token vectors \( X \in \mathbb{R}^{T \times C} \). Three learned projections give queries, keys and values for every token, and the seq2seq attention formula is applied with all tokens attending to all tokens:

$$
Q = XW_Q,\quad K = XW_K,\quad V = XW_V, \qquad \operatorname{Attn}(X) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d}} + M\right)V
$$

\( W_Q, W_K, W_V \in \mathbb{R}^{C \times d} \) are learned, \( d \) is the head size, and \( M \) is a mask: 0 where attention is allowed and \( -\infty \) where it is not (in a **causal** model, token \( t \) may not see tokens after \( t \)). Row \( t \) of the softmax is a probability distribution over the tokens that token \( t \) reads from.

**Multi-head attention.** Run \( h \) attentions in parallel with \( d = C/h \) each, concatenate, and mix with an output projection \( W_O \). Different heads learn different relations (previous token, matching bracket, subject of the verb) at the same cost as one big head.

```diagram
{"type":"flow","title":"Multi-head causal self-attention, with shapes","gap":[170,72],"nodes":[
 {"id":"x","label":"x","sub":"(B, T, C)","kind":"tensor","col":0,"row":0},
 {"id":"lin","label":"Linear C → 3C","sub":"then split into heads","col":1,"row":0},
 {"id":"qkv","label":"q, k, v","sub":"(B, h, T, d) each","kind":"tensor","col":2,"row":0},
 {"id":"mm1","label":"q·kᵀ/√d","kind":"op","col":2,"row":1},
 {"id":"sc","label":"scores","sub":"(B, h, T, T)","kind":"tensor","col":1,"row":1},
 {"id":"sm","label":"causal mask + softmax","col":0,"row":1,"hl":true},
 {"id":"mm2","label":"@ v","kind":"op","col":0,"row":2},
 {"id":"y","label":"heads","sub":"(B, h, T, d)","kind":"tensor","col":1,"row":2},
 {"id":"out","label":"concat + W_O","sub":"(B, T, C)","col":2,"row":2}],
 "edges":[{"from":"x","to":"lin"},{"from":"lin","to":"qkv"},{"from":"qkv","to":"mm1"},{"from":"mm1","to":"sc"},{"from":"sc","to":"sm"},
 {"from":"sm","to":"mm2"},{"from":"mm2","to":"y"},{"from":"y","to":"out"}],
 "caption":"The only T×T object is the score matrix: that is where the quadratic cost in sequence length lives."}
```

**The block.** Pre-norm residual wiring (previous lesson) around two sublayers:

$$
x \leftarrow x + \operatorname{MHA}(\operatorname{Norm}(x)), \qquad x \leftarrow x + \operatorname{MLP}(\operatorname{Norm}(x))
$$

The MLP is \( \operatorname{Linear}(C \to 4C) \to \text{GELU} \to \operatorname{Linear}(4C \to C) \), applied to each token separately (LLaMA-style models use a gated SwiGLU variant). Attention is the only place tokens exchange information.

> [!DEF] Permutation equivariance
> The property of a function on a list of items that reordering the input items simply reorders the outputs in the same way, without otherwise changing them.

> [!MATH] Why positions must be added: permutation equivariance
> Let \( P \) be a permutation matrix that reorders the tokens. Without a mask, \( (PX)W_Q (PXW_K)^\top = P\,QK^\top P^\top \), and softmax is applied row-wise, so
> $$
> \operatorname{Attn}(PX) = P\,\operatorname{softmax}\!\left(\tfrac{QK^\top}{\sqrt d}\right)P^\top P\,V = P\,\operatorname{Attn}(X)
> $$
> because \( P^\top P = I \). Shuffling the input just shuffles the output: attention by itself cannot tell "dog bites man" from "man bites dog". Positional information (added learned or sinusoidal vectors, or rotary embeddings that rotate \( q \) and \( k \) by position) breaks this symmetry. For sets, such as objects in a scene or points in a cloud, equivariance is exactly what you want, so you leave positions out.

## Worked example: causal self-attention on three tokens

Tokens \( X = [[1, 0], [0, 1], [1, 1]] \), one head, \( W_Q = W_K = W_V = I \), \( d = 2 \). Scores \( XX^\top/\sqrt{2} \):

$$
\frac{1}{\sqrt 2}\begin{bmatrix}1 & 0 & 1\\ 0 & 1 & 1\\ 1 & 1 & 2\end{bmatrix} = \begin{bmatrix}0.707 & 0 & 0.707\\ 0 & 0.707 & 0.707\\ 0.707 & 0.707 & 1.414\end{bmatrix}
$$

Apply the causal mask (drop the upper triangle) and softmax each row:

- Row 1 sees only itself: weight 1.
- Row 2: \( e^0 = 1,\ e^{0.707} = 2.028 \), so \( [0.330, 0.670] \).
- Row 3: \( e^{0.707} = 2.028 \) twice and \( e^{1.414} = 4.113 \); sum 8.169, so \( [0.248, 0.248, 0.503] \).

Output row 3 \( = 0.248\,[1,0] + 0.248\,[0,1] + 0.503\,[1,1] = [0.752, 0.752] \).

```diagram
{"type":"matrix","title":"Causal attention weights from the worked example","rows":["tok 1","tok 2","tok 3"],"cols":["tok 1","tok 2","tok 3"],"scale":"heat","digits":2,
 "values":[[1,null,null],[0.33,0.67,null],[0.25,0.25,0.5]],"hl":[[2,2]],
 "caption":"Each row sums to 1; the upper triangle is masked. Token 3 attends most to itself because its key matches its own query best."}
```

## In code

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class CausalSelfAttention(nn.Module):
    def __init__(self, C, n_head):
        super().__init__()
        assert C % n_head == 0
        self.h, self.d = n_head, C // n_head
        self.qkv = nn.Linear(C, 3 * C)                  # one matmul makes Q, K and V
        self.proj = nn.Linear(C, C)                     # W_O: mixes the heads back together

    def forward(self, x):                               # x: (B, T, C)
        B, T, C = x.shape
        q, k, v = self.qkv(x).split(C, dim=-1)          # each (B, T, C)
        q, k, v = (t.view(B, T, self.h, self.d).transpose(1, 2) for t in (q, k, v))  # (B, h, T, d)
        att = (q @ k.transpose(-2, -1)) / self.d ** 0.5                 # (B, h, T, T)
        mask = torch.ones(T, T, dtype=torch.bool, device=x.device).tril()
        att = att.masked_fill(~mask, float("-inf")).softmax(dim=-1)     # no peeking ahead
        y = att @ v                                                     # (B, h, T, d)
        y = y.transpose(1, 2).contiguous().view(B, T, C)                # concat heads: (B, T, C)
        return self.proj(y)

class Block(nn.Module):
    def __init__(self, C, n_head):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(C), nn.LayerNorm(C)
        self.attn = CausalSelfAttention(C, n_head)
        self.mlp = nn.Sequential(nn.Linear(C, 4 * C), nn.GELU(), nn.Linear(4 * C, C))

    def forward(self, x):                               # (B, T, C) -> (B, T, C)
        x = x + self.attn(self.ln1(x))                  # tokens talk to each other
        x = x + self.mlp(self.ln2(x))                   # each token thinks on its own
        return x

print(sum(p.numel() for p in Block(768, 12).parameters()))   # 7,087,872 ≈ 12·C²
```

In production code the four lines from `att = ...` to `att @ v` become one call, `F.scaled_dot_product_attention(q, k, v, is_causal=True)`, which dispatches to FlashAttention-style fused kernels.

> [!TRY] Check the worked example, the fused kernel and the symmetry
> ```python
> X = torch.tensor([[1., 0.], [0., 1.], [1., 1.]])                     # (T=3, C=2)
> s = (X @ X.T / 2 ** 0.5).masked_fill(~torch.ones(3, 3, dtype=torch.bool).tril(), float("-inf"))
> A = s.softmax(-1); print(A); print(A @ X)                            # rows [1], [.33 .67], [.25 .25 .50]; last output [.75 .75]
>
> torch.manual_seed(0)
> attn = CausalSelfAttention(64, 4); x = torch.randn(2, 10, 64)        # (B, T, C)
> q, k, v = (t.view(2, 10, 4, 16).transpose(1, 2) for t in attn.qkv(x).split(64, -1))
> fused = F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(2, 10, 64)
> print(torch.allclose(attn(x), attn.proj(fused), atol=1e-6))          # True
> ```
> Then remove the mask, permute the tokens with `x[:, torch.randperm(10)]`, and confirm the outputs are permuted the same way.

## Why it is general, and what it costs

Encoder-only, decoder-only and encoder-decoder models are the same block with different masks and heads:

```diagram
{"type":"compare","title":"Three ways to use the same block","cols":[
 {"title":"Encoder-only (BERT, ViT)","points":["No mask: every token sees all","Output: one vector per token or a pooled vector","Classification, retrieval, embeddings"],"verdict":"Understand"},
 {"title":"Decoder-only (GPT, LLaMA)","points":["Causal mask","Trained to predict the next token","Generation, chat, code; scales best"],"verdict":"Generate","hl":true},
 {"title":"Encoder-decoder (T5, Whisper)","points":["Encoder: full attention over input","Decoder: causal + cross-attention to encoder","Translation, speech-to-text"],"verdict":"Transform"}]}
```

**Cost.** Per token and layer, the projections and MLP cost about \( 24C^2 \) FLOPs (forward), and attention scores plus the weighted sum about \( 4TC \). Attention dominates only once \( T > 6C \): beyond about 4,600 tokens for \( C = 768 \). Memory for the \( T \times T \) scores is the bigger issue, which FlashAttention removes by never storing them.

**Parameters.** A block has about \( 12C^2 \) weights (\( 4C^2 \) attention, \( 8C^2 \) MLP); \( C = 768 \) gives the 7.09M printed above, and 12 such blocks are GPT-2 small's 85M non-embedding parameters.

## Pitfalls

> [!PITFALL]
> - Softmax over the wrong axis: it must be over **keys** (the last dimension of the \( T \times T \) scores), so each query's weights sum to 1.
> - `view` after `transpose` without `.contiguous()` (or use `reshape`): either an error or, with the wrong order of dims, silently scrambled heads.
> - Forgetting the causal mask when training a generator: the model "cheats" by reading the next token, training loss collapses, and generation is garbage.
> - Mixing padding and causal masks incorrectly: a fully masked row gives NaN after softmax; make sure every query can see at least itself.
> - Expecting a small Transformer trained from scratch on a small dataset to beat a CNN or RNN: weak inductive bias needs data or pretraining.

> [!DEF] Key-value cache (KV cache)
> During step-by-step text generation, the stored keys and values computed for all earlier tokens in every attention layer, reused at each new step so only the newest token's keys and values must be computed.

> [!DEF] Mixture of experts (MoE)
> A layer design in which several parallel sub-networks (experts) exist but a small learned router sends each token to only a few of them, so total parameters grow while the compute per token stays roughly constant.

> [!DEEP] What Transformer experts know
> **Attention is message passing on a complete graph.** Each layer is a graph neural network where every token is connected to every other and edge weights are computed by attention. Restrict the edges (sliding windows, sparse patterns, graph adjacency) and you get Longformer, BigBird or graph Transformers. Yun et al. (2020) proved Transformers with positional encodings are universal approximators of continuous sequence-to-sequence functions.
>
> **Heads do interpretable jobs.** Olsson et al. (2022) found "induction heads": a two-layer circuit that looks for the previous occurrence of the current token and copies what followed it. Their appearance coincides with a jump in in-context learning ability during training, a concrete mechanism for "learning from the prompt".
>
> **Inference is memory-bound.** Generating one token reuses cached keys and values for all previous tokens (the KV cache), of size \( 2 \times L \times T \times C \) numbers per sequence. Multi-query and grouped-query attention (Shazeer, 2019; Ainslie et al., 2023) share keys and values across heads to shrink it 4–8×; most current LLMs use GQA.
>
> **Positions.** Learned absolute embeddings (GPT-2, ViT) do not extrapolate past the training length. RoPE (Su et al., 2021) rotates each query/key pair by an angle proportional to position so their dot product depends only on the **relative** offset; it is the default in LLaMA-family models and can be stretched to longer contexts with interpolation. ALiBi adds a distance-proportional penalty to scores instead.
>
> **Mixture of experts.** Replacing the MLP with \( E \) expert MLPs and a router that sends each token to the top \( k \) (Switch, Mixtral, DeepSeek-V3) multiplies parameters while keeping per-token compute roughly constant: the MLP is where most of a Transformer's knowledge capacity lives.
>
> **Why it won.** Not because attention is magic, but because the block is a few big matmuls (perfect for GPUs), has a short gradient path between any two positions, and scales predictably: loss falls as a power law in parameters and data (Kaplan et al., 2020). The GenAI track covers tokenisation, RoPE, the KV cache, decoding strategies, pretraining and fine-tuning in depth.

### Interview angle

Expect "explain self-attention with shapes", "why divide by \( \sqrt{d} \)?", "why multiple heads?", "why do Transformers need positional encodings?", "what is the cost in sequence length?" and "encoder vs decoder models". Being able to write `CausalSelfAttention` from memory is now a common screen.

> [!INTERVIEW]
> Answer in layers: the formula, the shapes (\( (B, h, T, T) \) scores), the reason for each piece (scaling for softmax saturation, heads for multiple relations, mask for causality, positions because attention is permutation-equivariant), then the systems view: \( 12C^2 \) parameters per block, quadratic score memory solved by FlashAttention, KV cache solved by GQA.

> [!REMEMBER]
> - \( \operatorname{softmax}(QK^\top/\sqrt{d} + M)V \): content-based mixing across tokens; the MLP works per token.
> - Block = pre-norm residual attention + pre-norm residual MLP; about \( 12C^2 \) parameters.
> - Attention is permutation-equivariant, so positions must be injected; cost is quadratic in \( T \) for the score matrix.

### Check yourself
- What are Q, K and V in self-attention and where do they come from? :: Three learned linear projections of the same token vectors: queries ask, keys are matched against, values are mixed.
- Why must positional information be added to a Transformer? :: Self-attention is permutation-equivariant: shuffling inputs only shuffles outputs, so word order would be invisible.
- In the worked example, what weights does token 3 put on tokens 1, 2, 3? :: About [0.248, 0.248, 0.503].
- Roughly how many parameters does a Transformer block with width C have? :: About 12C²: 4C² in attention (Q, K, V, O) and 8C² in the 4× MLP.
- When does the attention-score computation dominate the FLOPs of a layer? :: When sequence length T exceeds about 6C.

### Flashcards
- Self-attention :: softmax(QKᵀ/√d + mask)V with Q, K, V projected from the same tokens; each token mixes information from all allowed tokens.
- Multi-head attention :: h parallel attentions of size C/h, concatenated and projected by W_O; different heads learn different relations.
- Causal mask :: −∞ above the diagonal of the score matrix so token t cannot see later tokens.
- Transformer block :: x + MHA(Norm(x)), then x + MLP(Norm(x)); attention = communication, MLP = per-token computation.
- Permutation equivariance :: Attn(PX) = P·Attn(X); positions (learned, sinusoidal, RoPE) break the symmetry.
- Encoder vs decoder Transformer :: Encoder: full attention (BERT, ViT). Decoder: causal attention, next-token prediction (GPT).
- Attention cost :: O(T²) score memory and O(T²C) FLOPs per layer; projections and MLP O(TC²).
- KV cache :: Stored keys and values of past tokens reused at each generation step; GQA/MQA shrink it.

# Efficient training recipes: data loading, mixed precision, checkpointing, gradient accumulation
<!-- mins: 20 | tags: deep-learning, pytorch, efficiency, dataloader, mixed-precision, checkpointing -->

> [!TLDR]
> Efficient training means the GPU never waits and never runs out of memory. Keep it fed with parallel, prefetching data loading; halve memory and double speed with bf16 autocast; trade compute for memory with activation checkpointing; emulate big batches with correctly weighted gradient accumulation; and save complete, atomic training checkpoints so a crash costs minutes. Measure with MFU and a profiler, not by feel.

> [!DEF] Activation checkpointing (gradient checkpointing)
> A memory-saving training technique that keeps only some intermediate activations from the forward pass and recomputes the discarded ones during the backward pass when they are needed, trading roughly one extra forward pass of compute for much less memory.

> [!DEF] Model FLOPs utilisation (MFU)
> The fraction of the hardware's peak arithmetic throughput that a training run actually spends on the model's necessary computation: useful floating-point operations per second divided by the GPUs' theoretical maximum.
> *Example:* 525 TFLOP/s achieved on 8 GPUs with 312 TFLOP/s peak each is 21% MFU.

> [!DEF] Pinned memory (page-locked memory)
> Host (CPU) memory that the operating system is not allowed to move or swap out, so the GPU can copy from it directly and asynchronously while it keeps computing.

> [!DEF] Prefetching
> Preparing the next items of work, such as the next data batches, in the background before they are requested, so the consumer (here the GPU) never has to wait for them.

## The problem

You rent 8 GPUs for a week. Typical first runs waste most of it: the GPU sits idle while Python decodes JPEGs, a batch that would train well does not fit in memory, and a node failure on day 4 means starting again because only the weights were saved. None of this is about the model; it is plumbing, and it decides whether an experiment takes a day or a month.

This lesson is the practical recipe. (The GPU lesson covers the hardware view: memory per parameter, DDP and FSDP.)

> [!ANALOGY]
> A restaurant kitchen. The chef (GPU) is expensive and fast; if the prep cooks (data workers) are slow, the chef stands idle. Mixed precision is using smaller plates so more fit on the pass. Activation checkpointing is throwing away prep notes and redoing a step when needed. Checkpoints are writing down the full state of every order so a power cut does not lose the evening.

## The intuition: keep the GPU busy

```diagram
{"type":"timeline","title":"Data loading: serial vs parallel prefetch","width":420,"lanes":["main process","GPU"],"unit":"t","max":9,"tick":1,
 "spans":[{"lane":"main process","start":0,"end":2,"label":"load b1"},{"lane":"main process","start":3,"end":5,"label":"load b2"},{"lane":"main process","start":6,"end":8,"label":"load b3"},
 {"lane":"GPU","start":0,"end":2,"label":"idle","kind":"idle"},{"lane":"GPU","start":2,"end":3,"label":"b1"},{"lane":"GPU","start":3,"end":5,"label":"idle","kind":"idle"},{"lane":"GPU","start":5,"end":6,"label":"b2"},{"lane":"GPU","start":6,"end":8,"label":"idle","kind":"idle"},{"lane":"GPU","start":8,"end":9,"label":"b3"}],
 "note":"num_workers=0: the GPU computes 3 of 9 time units (33% busy).",
 "steps":[
  {"note":"num_workers=0: the GPU computes 3 of 9 time units (33% busy)."},
  {"lanes":["worker 1","worker 2","worker 3","GPU"],
   "spans":[{"lane":"worker 1","start":0,"end":2,"label":"b1"},{"lane":"worker 1","start":2,"end":4,"label":"b4"},{"lane":"worker 1","start":4,"end":6,"label":"b7"},
   {"lane":"worker 2","start":0,"end":2,"label":"b2"},{"lane":"worker 2","start":2,"end":4,"label":"b5"},{"lane":"worker 2","start":4,"end":6,"label":"b8"},
   {"lane":"worker 3","start":0,"end":2,"label":"b3"},{"lane":"worker 3","start":2,"end":4,"label":"b6"},{"lane":"worker 3","start":4,"end":6,"label":"b9"},
   {"lane":"GPU","start":0,"end":2,"label":"warm-up","kind":"idle"},{"lane":"GPU","start":2,"end":9,"label":"b1 b2 b3 b4 b5 b6 b7","hl":true}],
   "note":"num_workers=3 with prefetch: after warm-up the GPU never waits (7 batches in the same time)."}],
 "caption":"Loading must run in parallel with compute. If workers × (1 / load time) ≥ 1 / step time, data is never the bottleneck."}
```

> [!KEY]
> Throughput is set by the slowest stage of the pipeline. First make sure data loading is not that stage (GPU utilisation near 100% in `nvidia-smi`, no gaps in the profiler), then make the GPU stage itself cheaper (bf16, fused kernels, `torch.compile`), then fit bigger batches (checkpointing, accumulation).

## How it works

### 1. Data loading

- `num_workers > 0` runs `Dataset.__getitem__` (decode, augment) in separate processes, sidestepping the Python GIL. Start with the number of CPU cores per GPU and tune.
- `pin_memory=True` puts batches in page-locked host memory so `x.to("cuda", non_blocking=True)` is an asynchronous DMA copy that overlaps with compute.
- `prefetch_factor` (batches each worker prepares ahead) and `persistent_workers=True` (do not respawn workers each epoch) remove stalls at epoch boundaries.
- Store data in large sequential shards (tar/WebDataset, Parquet, Arrow, memory-mapped token arrays), not millions of tiny files: random small-file reads are the classic hidden bottleneck on network storage.

### 2. Mixed precision (bf16)

Wrap the forward pass and loss in `torch.autocast(device_type="cuda", dtype=torch.bfloat16)`. Matmuls and convolutions run on tensor cores in bf16; reductions, softmax and losses stay in fp32; master weights and optimizer state stay fp32. bf16 has fp32's exponent range, so no loss scaling is needed (fp16 needs `GradScaler`; see the GPU lesson).

### 3. Activation checkpointing

Backward needs the activations saved during forward; for deep models they dominate memory. Checkpointing stores only the inputs of selected segments and **recomputes** the rest during backward.

```diagram
{"type":"flow","title":"Activation checkpointing with 2 segments","gap":[150,80],"nodes":[
 {"id":"x0","label":"x₀ (saved)","kind":"tensor","col":0,"row":0,"hl":true},
 {"id":"l1","label":"layers 1-2","sub":"activations freed","col":1,"row":0},
 {"id":"x2","label":"x₂ (saved)","kind":"tensor","col":2,"row":0,"hl":true},
 {"id":"l2","label":"layers 3-4","sub":"activations freed","col":2,"row":1},
 {"id":"loss","label":"loss","kind":"tensor","col":1,"row":1}],
 "edges":[{"from":"x0","to":"l1"},{"from":"l1","to":"x2"},{"from":"x2","to":"l2"},{"from":"l2","to":"loss"}],
 "note":"Forward: keep only the segment inputs x₀ and x₂; everything inside the segments is freed.",
 "steps":[
  {"note":"Forward: keep only the segment inputs x₀ and x₂; everything inside the segments is freed."},
  {"nodes":[{"id":"x0","label":"x₀ (saved)","kind":"tensor","col":0,"row":0},{"id":"l1","label":"layers 1-2","sub":"activations freed","col":1,"row":0},{"id":"x2","label":"x₂ (saved)","kind":"tensor","col":2,"row":0,"hl":true},{"id":"l2","label":"layers 3-4","sub":"re-run forward, then backprop","col":2,"row":1,"hl":true},{"id":"loss","label":"loss","kind":"tensor","col":1,"row":1}],
   "note":"Backward reaches segment 2: re-run layers 3-4 from x₂ to rebuild their activations, then backprop through them."},
  {"nodes":[{"id":"x0","label":"x₀ (saved)","kind":"tensor","col":0,"row":0,"hl":true},{"id":"l1","label":"layers 1-2","sub":"re-run forward, then backprop","col":1,"row":0,"hl":true},{"id":"x2","label":"x₂ (saved)","kind":"tensor","col":2,"row":0},{"id":"l2","label":"layers 3-4","sub":"done, freed again","col":2,"row":1},{"id":"loss","label":"loss","kind":"tensor","col":1,"row":1}],
   "note":"Then segment 1 from x₀. Peak memory: two saved inputs + one segment's activations. Cost: one extra forward pass."}],
 "caption":"Memory drops from all layers' activations to roughly one segment's worth, for about 30% more compute."}
```

> [!MATH] The \( \sqrt{L} \) rule (Chen et al., 2016)
> Split \( L \) equal layers into \( k \) segments. You store \( k \) segment inputs plus, during backward, one segment's \( L/k \) layers of activations:
> $$
> \text{memory} \propto k + \frac{L}{k}, \qquad \frac{d}{dk}\Big(k + \frac{L}{k}\Big) = 0 \;\Rightarrow\; k = \sqrt{L},\ \ \text{memory} \propto 2\sqrt{L}
> $$
> A 100-layer net needs about 20 layers' worth of activations instead of 100. Compute rises by one extra forward pass; since backward costs about 2× forward, a step goes from 3 to 4 forward-equivalents: about 33% slower.

### 4. Gradient accumulation, weighted correctly

Run \( K \) micro-batches, call `backward()` on each, step once. Gradients add up in `.grad`, so scale each micro-batch loss so the **sum** equals the loss you actually want.

> [!MATH] Mean of means is not the token mean
> For language models the target is usually the mean loss over all \( N = \sum_k n_k \) tokens in the step: \( \frac{1}{N}\sum_k \sum_{i} \ell_{k,i} \). Averaging each micro-batch first and dividing by \( K \) gives \( \frac{1}{K}\sum_k \frac{1}{n_k}\sum_i \ell_{k,i} \), which over-weights tokens in short micro-batches. They are equal only when all \( n_k \) are equal. The fix: compute `reduction="sum"` losses and divide by the total token count \( N \) of the whole step (several popular trainers had exactly this bug until 2024).

### 5. Training-state checkpoints

A resumable checkpoint is everything that influences the next step, not just the weights:

```diagram
{"type":"stack","title":"What a resumable checkpoint contains","layers":[
 {"label":"model state_dict","sub":"weights + buffers"},
 {"label":"optimizer state_dict","sub":"Adam m, v, step count","hl":true},
 {"label":"LR scheduler state","sub":"where in warmup / decay"},
 {"label":"GradScaler state (fp16 only)","sub":"current loss scale"},
 {"label":"step, epoch, data position","sub":"which samples were seen"},
 {"label":"RNG states","sub":"torch, CUDA, NumPy, Python"},
 {"label":"config + git commit","sub":"to know what you resumed"}],
 "caption":"Lose the optimizer state and Adam restarts with m = v = 0: the effective step size jumps and the loss spikes after every resume."}
```

## Worked example: is this run efficient?

> [!DEF] FLOP (floating-point operation)
> One elementary arithmetic operation, such as an add or a multiply, on floating-point numbers; FLOP/s (FLOPs per second) measures compute speed, and a multiply-add counts as 2 FLOPs.
> *Example:* an A100 GPU peaks at about 312 TFLOP/s (\( 3.12\times10^{14} \)) in bf16.

A 350M-parameter Transformer trains on 8 A100s (bf16 dense peak 312 TFLOP/s each) with 0.5M tokens per optimizer step and a step time of 2.0 s.

$$
\begin{aligned}
\text{achieved} &= \frac{6 \times 350\text{M} \times 0.5\text{M tokens}}{2.0\ \text{s}} = 5.25 \times 10^{14}\ \text{FLOP/s} = 525\ \text{TFLOP/s}\\
\text{MFU} &= \frac{525}{8 \times 312} = 21\%
\end{aligned}
$$

The factor 6 is FLOPs per parameter per token for forward plus backward. 21% is poor for a model this size (40–55% is good), so profile: likely the data pipeline, small micro-batches, an unfused attention, or a sync like `.item()` every step. Recompute MFU after each fix; it is the one number that tells you whether you are wasting the cluster.

## In code

```python
import torch
from torch.utils.data import DataLoader
from torch.utils.checkpoint import checkpoint

train_dl = DataLoader(train_ds, batch_size=micro_bs, shuffle=True,
                      num_workers=8,             # decode/augment in parallel processes
                      pin_memory=True,           # page-locked memory: async host-to-GPU copies
                      persistent_workers=True,   # keep workers alive across epochs
                      prefetch_factor=4,         # batches each worker prepares ahead
                      drop_last=True)            # constant shapes: no recompiles

class Net(torch.nn.Module):                      # activation checkpointing inside the model
    def forward(self, x):                        # x: (B, T, C)
        for blk in self.blocks:
            x = checkpoint(blk, x, use_reentrant=False) if self.training else blk(x)
        return self.head(self.norm(x))

model = torch.compile(Net(cfg).to(device))       # fuse elementwise kernels (PyTorch 2.x)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.1, fused=True)  # fused: CUDA only

accum = 8
for i, (x, y) in enumerate(train_dl):
    x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
    with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
        loss = loss_fn(model(x), y) / accum      # equal-sized micro-batches; else weight by tokens
    loss.backward()                              # outside autocast; grads accumulate in fp32
    if (i + 1) % accum == 0:
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step(); sched.step()                 # schedule counts optimizer steps, not micro-batches
        opt.zero_grad(set_to_none=True)
```

```python
import os, random, numpy as np, torch

def save_checkpoint(path, model, opt, sched, step):
    state = {"model": model.state_dict(), "optimizer": opt.state_dict(),
             "scheduler": sched.state_dict(), "step": step,
             "rng": {"torch": torch.get_rng_state(), "numpy": np.random.get_state(),
                     "python": random.getstate()}}          # add torch.cuda.get_rng_state_all() on GPU
    torch.save(state, path + ".tmp")
    os.replace(path + ".tmp", path)              # atomic rename: a crash never leaves a half-written file

def load_checkpoint(path, model, opt, sched):
    state = torch.load(path, map_location="cpu", weights_only=False)   # trusted file: contains NumPy state
    model.load_state_dict(state["model"]); opt.load_state_dict(state["optimizer"])
    sched.load_state_dict(state["scheduler"])
    torch.set_rng_state(state["rng"]["torch"]); np.random.set_state(state["rng"]["numpy"])
    random.setstate(state["rng"]["python"])
    return state["step"]                         # resume the loop from here
```

With these two functions, "train 10 steps" and "train 5, save, load into a fresh process, train 5 more" produce bit-identical weights on CPU (on GPU, also enable deterministic algorithms).

> [!TRY] Prove checkpointing and accumulation are exact (CPU is fine)
> ```python
> import torch, torch.nn as nn
> from torch.utils.checkpoint import checkpoint
> torch.manual_seed(0)
> blocks = nn.ModuleList([nn.Sequential(nn.Linear(256, 1024), nn.GELU(), nn.Linear(1024, 256)) for _ in range(8)])
> x = torch.randn(64, 256)                                         # (B, C)
> def loss_fn(ckpt):
>     h = x
>     for b in blocks:
>         h = h + (checkpoint(b, h, use_reentrant=False) if ckpt else b(h))
>     return h.pow(2).mean()
> grads = []
> for ckpt in (False, True):
>     blocks.zero_grad(); loss_fn(ckpt).backward(); grads.append(blocks[0][0].weight.grad.clone())
> print(torch.equal(grads[0], grads[1]))                           # True: same gradients, less memory
>
> model = nn.Linear(8, 5); ce = nn.CrossEntropyLoss(reduction="sum")
> xs = [torch.randn(n, 8) for n in (3, 7, 10)]; ys = [torch.randint(0, 5, (n,)) for n in (3, 7, 10)]
> model.zero_grad(); (ce(model(torch.cat(xs)), torch.cat(ys)) / 20).backward(); full = model.weight.grad.clone()
> model.zero_grad()
> for xb, yb in zip(xs, ys): (ce(model(xb), yb) / 20).backward()   # sum / total count
> print(torch.allclose(model.weight.grad, full, atol=1e-6))        # True
> model.zero_grad()
> for xb, yb in zip(xs, ys): (nn.functional.cross_entropy(model(xb), yb) / 3).backward()   # mean of means
> print(torch.allclose(model.weight.grad, full, atol=1e-6))        # False
> ```

## Pitfalls

> [!PITFALL]
> - Calling `sched.step()` every micro-batch: the schedule runs \( K \times \) too fast and warmup ends early.
> - Saving only `model.state_dict()`: on resume Adam restarts from zero moments and the loss spikes.
> - Saving a compiled or DDP-wrapped model: keys get prefixes (`_orig_mod.`, `module.`) and loading into a plain model fails. Save `model.module` / the original module.
> - Too many workers: each holds a copy of the dataset object and its own prefetch buffer; RAM explodes. Keep heavy objects lazily opened inside workers.
> - Random augmentation libraries other than torch/NumPy/random are not reseeded per worker; seed them in `worker_init_fn` or workers produce identical "random" crops.
> - Using `GradScaler` with bf16 (unnecessary) or skipping it with fp16 (gradients underflow).
> - Gradient accumulation under DDP without `model.no_sync()` on non-final micro-batches: one all-reduce per micro-batch instead of per step.

> [!DEF] Sequence packing
> Filling each fixed-length training row by concatenating several shorter documents (separated by an end-of-text token) instead of padding each document out to full length, so almost no compute is wasted on padding.

> [!DEEP] What large-scale training engineers optimise
> **Sequence packing.** Padding a batch of variable-length documents to the longest one wastes compute on pad tokens. LLM pretraining concatenates documents separated by an end-of-text token into fixed-length rows; newer recipes also block attention across document boundaries (variable-length FlashAttention). For fine-tuning, length bucketing (batch similar lengths together) gives most of the benefit.
>
> **Selective recomputation.** Korthikanti et al. (2022) measured Transformer activations at about \( sbh(34 + 5as/h) \) bytes per layer (sequence \( s \), batch \( b \), width \( h \), heads \( a \)) in 16-bit. The \( 5as/h \) term (attention scores, softmax, dropout masks) is large but cheap to recompute, so recomputing only it saves most memory for a few percent of compute. FlashAttention never stores the scores at all, which is why it reduces memory as well as time.
>
> **How often to checkpoint.** If saving takes \( \delta \) seconds and the job's mean time between failures is \( M \), the Young–Daly interval \( \tau \approx \sqrt{2\delta M} \) minimises expected lost time. With \( \delta = 60 \) s and \( M = 5 \) h for a large job, \( \tau \approx 25 \) min. Large clusters save asynchronously (copy to CPU, write in the background) and in sharded form (`torch.distributed.checkpoint`) so each rank writes only its slice.
>
> **Deterministic, resumable data.** Resuming mid-epoch requires the sampler to skip exactly the samples already seen; streaming datasets (WebDataset, MosaicML Streaming, HF streaming) track a sample index or shard offset per rank. Getting this wrong silently repeats or skips data after every preemption.
>
> **Kernel-level wins.** `torch.compile` fuses chains of elementwise ops (activation, bias, dropout, residual add) into one kernel, cutting memory traffic; CUDA graphs remove CPU launch overhead for small models; fused optimizers update all parameters in a few kernels. Combined with bf16 and FlashAttention, these routinely double throughput without touching the model.
>
> **Offloading.** When GPU memory is the limit and PCIe bandwidth is not, ZeRO-Offload / FSDP CPU offload keep optimizer state (12 bytes per parameter) in CPU RAM and run the optimizer step there, fitting models several times larger on one GPU at a throughput cost.

### Interview angle

"Your GPU utilisation is 30%; what do you do?", "How do you train with a batch that does not fit in memory?", "What do you save in a checkpoint?" and "What is MFU?" are typical ML-infrastructure questions. Answer with measurement first, then the specific lever.

> [!INTERVIEW]
> Lead with numbers: "MFU = 6 × params × tokens/s ÷ peak FLOP/s; below about 30% I profile. If the GPU has gaps, it is data loading: more workers, pinned memory, sharded storage. If memory-bound, bf16 autocast, then activation checkpointing (about 33% more compute for roughly √L memory), then accumulation with token-weighted loss. And I checkpoint model, optimizer, scheduler, RNG and data position atomically."

> [!REMEMBER]
> - Feed the GPU: `num_workers`, `pin_memory`, prefetch, sharded data; verify with utilisation and a profiler.
> - Memory levers: bf16 autocast, activation checkpointing (\( \approx\sqrt{L} \) memory, +1 forward), gradient accumulation (divide by total tokens).
> - Checkpoint everything that affects the next step, write atomically, and track MFU.

### Check yourself
- What do `num_workers` and `pin_memory=True` each buy you? :: Parallel decoding/augmentation in worker processes, and page-locked memory for asynchronous host-to-GPU copies.
- What does activation checkpointing trade, and what is the optimal number of segments for L layers? :: Compute for memory: one extra forward pass; about √L segments, giving memory ∝ 2√L.
- Why can "divide each micro-batch mean by K" be wrong for language models? :: Micro-batches have different token counts; the correct step loss is the sum over all tokens divided by the total token count.
- List four things a resumable checkpoint must include besides weights. :: Optimizer state, scheduler state, step/data position, RNG states (and GradScaler state for fp16).
- A 350M model processes 0.25M tokens/s on 8 GPUs with 312 TFLOP/s peak each. MFU? :: 6 × 350M × 0.25M = 5.25e14 FLOP/s; 525 / 2,496 ≈ 21%.

### Flashcards
- `pin_memory=True` :: Page-locked host memory so `.to(device, non_blocking=True)` copies asynchronously.
- `persistent_workers` / `prefetch_factor` :: Keep DataLoader workers alive across epochs / how many batches each worker prepares ahead.
- Activation checkpointing :: Store segment inputs only; recompute activations in backward; ≈ √L memory for ≈ 33% more compute.
- Token-weighted accumulation :: Sum losses over tokens and divide by the step's total token count, not the mean of micro-batch means.
- Resumable checkpoint :: Model, optimizer, scheduler, scaler, step/data position, RNG states, config; saved atomically (write tmp, then rename).
- MFU :: Model FLOPs utilisation = 6 · params · tokens/s ÷ peak FLOP/s; 40–55% is good for large Transformers.
- Sequence packing :: Concatenate documents into fixed-length rows to avoid wasting compute on padding.
- Young–Daly interval :: Checkpoint every ≈ √(2 · save time · MTBF) to minimise expected lost work.

# Vision Transformers and modern CNNs (ConvNeXt) at a glance
<!-- mins: 18 | tags: deep-learning, vit, convnext, vision, transformer, cnn -->

> [!TLDR]
> A Vision Transformer (ViT) cuts an image into 16×16 patches, treats each patch as a token and runs a standard Transformer encoder: almost no image-specific assumptions, so it needs lots of data or strong augmentation, and then it scales beautifully. ConvNeXt answered back by modernising a ResNet step by step with Transformer-era design and training choices, matching Swin Transformers with pure convolutions. Lesson: the training recipe and scale matter as much as attention versus convolution.

> [!DEF] Vision Transformer (ViT)
> An image model (Dosovitskiy et al., 2020) that cuts an image into fixed-size square patches, turns each patch into a token vector with a linear projection, adds position information, and processes the resulting sequence with a standard Transformer encoder.
> *Example:* ViT-B/16 turns a 224×224 image into 196 tokens of 16×16 pixels.

> [!DEF] Patch embedding (patchify)
> The first layer of a ViT-style model: it splits the image into non-overlapping \( P \times P \) patches and maps each flattened patch to a vector with one shared linear layer, which is the same as a convolution whose kernel size and stride both equal \( P \).

> [!DEF] ConvNeXt
> A pure convolutional network family (Liu et al., 2022) built by modernising ResNet-50 step by step with Transformer-era design and training choices (large depthwise kernels, LayerNorm, GELU, AdamW and heavy augmentation), matching comparable vision Transformers without any attention.

> [!DEF] Inductive bias
> The assumptions built into a model's architecture or training that make it prefer some solutions over others before seeing data; strong, correct biases help with little data, while weak ones need more data but can fit more.
> *Example:* a CNN's locality and weight sharing assume a pattern means the same thing anywhere in the image.

## The problem

By 2020 Transformers had taken over NLP, but vision still ran on CNNs. Two questions followed. Can a plain Transformer, with no convolutions, do vision? And if it can, is attention really the reason, or were CNNs simply being trained with an outdated recipe?

> [!ANALOGY]
> A CNN is a detective told "clues are local and look the same everywhere", so it learns fast from few cases. A ViT is a detective given no hints at all: slower to learn from a handful of cases, but after reading millions it finds patterns the hints would have hidden. ConvNeXt is the first detective retrained with the second one's modern methods, and it turns out to be just as good.

## The intuition: an image as a sequence of patches

```diagram
{"type":"flow","title":"ViT-B/16 forward pass with shapes","gap":[168,74],"nodes":[
 {"id":"img","label":"image","sub":"(B, 3, 224, 224)","kind":"tensor","col":0,"row":0},
 {"id":"pe","label":"patchify + project","sub":"Conv2d k=16, s=16","col":1,"row":0},
 {"id":"tok","label":"patch tokens","sub":"(B, 196, 768)","kind":"tensor","col":2,"row":0},
 {"id":"cls","label":"prepend [CLS], add pos","sub":"(B, 197, 768)","col":2,"row":1},
 {"id":"enc","label":"12 × Transformer block","sub":"pre-norm, full attention","col":1,"row":1,"hl":true},
 {"id":"c","label":"[CLS] output","sub":"(B, 768)","kind":"tensor","col":0,"row":1},
 {"id":"head","label":"LayerNorm + Linear","sub":"→ (B, 1000) logits","col":0,"row":2}],
 "edges":[{"from":"img","to":"pe"},{"from":"pe","to":"tok"},{"from":"tok","to":"cls"},{"from":"cls","to":"enc"},{"from":"enc","to":"c"},{"from":"c","to":"head"}],
 "caption":"224/16 = 14, so 14 × 14 = 196 patches; each 16×16×3 = 768 numbers is linearly projected to a 768-dim token. From there it is exactly the Transformer block from the attention lesson."}
```

> [!KEY]
> "Patchify" is just a convolution whose kernel size equals its stride. Everything after it is the generic Transformer: the only image-specific knowledge left is the patch grid and the position embeddings, which are learned.

## How it works

### ViT (Dosovitskiy et al., 2020, "An Image is Worth 16x16 Words")

> [!DEF] Classification token ([CLS] token)
> An extra learned vector placed at the start of a Transformer's input sequence that carries no content of its own; after the blocks its output, having attended to all other tokens, is used as the summary of the whole input for classification.

1. Split the \( H \times W \) image into \( N = HW/P^2 \) patches of size \( P \times P \) and flatten each to a vector of length \( 3P^2 \).
2. Project linearly to width \( D \) (equivalently, `Conv2d(3, D, P, stride=P)`).
3. Prepend a learned `[CLS]` token and add learned position embeddings.
4. Run \( L \) pre-norm Transformer encoder blocks with full (unmasked) attention.
5. Classify from the final `[CLS]` vector (or the mean of all tokens).

**The catch: data.** Trained on ImageNet-1k (1.3M images) alone, the original ViT-B/16 scored below 78%, worse than a ResNet of similar cost. Pretrained on JFT-300M it beat the best CNNs (ViT-H/14 reached 88.55% on ImageNet). Without locality and weight sharing built in, the model must learn them from data. DeiT (Touvron et al., 2021) closed the gap on ImageNet-1k alone with heavy augmentation (RandAugment, Mixup, CutMix), stochastic depth, long AdamW schedules and distillation from a CNN teacher: DeiT-B reached 81.8%.

> [!MATH] Tokens, cost and resolution
> With patch size \( P \), an \( H \times W \) image gives \( N = HW/P^2 \) tokens. Per block, attention scores cost \( O(N^2 D) \) and the projections and MLP \( O(N D^2) \). Doubling resolution quadruples \( N \) and multiplies the score matrix by 16:
> $$
> 224^2 \to N = 196, \qquad 448^2 \to N = 784, \qquad 1024^2 \to N = 4096
> $$
> At \( D = 768 \) attention dominates once \( N > 6D \approx 4{,}600 \), i.e. around 1,000-pixel images, which is why detection and segmentation backbones (Swin, ViTDet, SAM's encoder) use windowed attention at high resolution. Changing resolution also changes the patch grid, so learned position embeddings are bicubically interpolated to the new grid when fine-tuning.

### Swin and the hierarchy

> [!DEF] Swin Transformer
> A hierarchical vision Transformer (Liu et al., 2021) that computes attention only within small local windows of patches, shifts those windows between layers so information crosses window borders, and merges patches between stages, so cost grows linearly with image size.

Swin Transformer (Liu et al., 2021) brought CNN structure back: attention only inside local 7×7-token windows (cost linear in \( N \)), windows shifted between layers so information crosses boundaries, and patch merging that halves resolution and doubles channels per stage, like a ResNet. Swin-T reached 81.3% on ImageNet-1k at 4.5 GFLOPs (vs ResNet-50's 76.1% at 4.1 GFLOPs) and became the go-to detection backbone.

### ConvNeXt (Liu et al., 2022, "A ConvNet for the 2020s")

> [!DEF] Depthwise convolution
> A convolution in which each input channel is filtered by its own single kernel, with no mixing between channels; it is far cheaper than a normal convolution and is usually paired with a 1×1 convolution that mixes channels.
> *Example:* `nn.Conv2d(C, C, 7, padding=3, groups=C)`.

Start from ResNet-50 and apply Transformer-era choices one at a time, measuring each:

| Step | ImageNet-1k top-1 |
|---|---|
| ResNet-50, 2015 recipe | 76.1 |
| Modern recipe: AdamW, 300 epochs, Mixup/CutMix, RandAugment, stochastic depth, label smoothing | 78.8 |
| Stage ratio (3, 4, 6, 3) → (3, 3, 9, 3) | 79.4 |
| "Patchify" stem: 4×4 conv, stride 4 | 79.5 |
| Depthwise conv (ResNeXt-style), width 64 → 96 | 80.5 |
| Inverted bottleneck (expand 4× inside the block) | 80.6 |
| Depthwise conv moved up, kernel 3×3 → 7×7 | 80.6 |
| GELU, one activation per block | 81.3 |
| One norm per block, BatchNorm → LayerNorm | 81.5 |
| Separate downsampling layers | **82.0** |

```diagram
{"type":"plot","title":"ConvNeXt: modernising a ResNet step by step","x":[0,9],"y":[75,83],"xlabel":"cumulative change (rows of the table)","ylabel":"top-1 %",
 "series":[{"label":"ResNet-50 → ConvNeXt-T","kind":"line","points":[[0,76.1],[1,78.8],[2,79.4],[3,79.5],[4,80.5],[5,80.6],[6,80.6],[7,81.3],[8,81.5],[9,82.0]]}],
 "marks":[{"y":81.3,"label":"Swin-T 81.3"},{"at":[1,78.8],"label":"recipe alone +2.7"},{"at":[9,82.0],"label":"82.0"}],
 "caption":"Almost half the gain is the training recipe; the rest is design borrowed from Transformers. No attention anywhere, and it ends above Swin-T at the same FLOPs."}
```

The resulting block looks like a Transformer block with the attention replaced by a depthwise convolution:

```diagram
{"type":"stack","title":"ConvNeXt block (dim C)","layers":[
 {"label":"x + γ ⊙ (…)","sub":"residual + LayerScale","tag":"out","hl":true},
 {"label":"Linear 4C → C","sub":"1×1 conv"},
 {"label":"GELU"},
 {"label":"Linear C → 4C","sub":"1×1 conv"},
 {"label":"LayerNorm","sub":"over channels"},
 {"label":"depthwise conv 7×7","sub":"groups = C","tag":"in"}],
 "side":[{"label":"channel mixing (MLP)","from":1,"to":3},{"label":"spatial mixing","from":5,"to":5}],
 "caption":"Spatial mixing per channel (like attention mixes tokens), then a 4× MLP per pixel (exactly a Transformer MLP). One norm, one activation."}
```

## Worked example: counting ViT-B/16

| Part | Parameters |
|---|---|
| Patch embedding: \( 768 \times (3 \cdot 16 \cdot 16) + 768 \) | 590,592 |
| `[CLS]` token + position embeddings \( (1 + 197) \times 768 \) | 152,064 |
| 12 blocks × 7,087,872 (≈ \( 12D^2 \) each) | 85,054,464 |
| Final LayerNorm + head \( 768 \times 1000 + 1000 \) | 770,536 |
| **Total** | **86,567,656 ≈ 86.6M** |

98% of the weights are in the Transformer blocks; the image-specific part (patch embedding) is under 1%. Compare ConvNeXt-T: 28.6M parameters, 4.5 GFLOPs, 82.1% top-1; ResNet-50: 25.6M, 4.1 GFLOPs.

## In code

```python
import torch
import torch.nn as nn

class ViT(nn.Module):
    def __init__(self, img=224, patch=16, dim=768, depth=12, heads=12, n_classes=1000):
        super().__init__()
        self.patch_embed = nn.Conv2d(3, dim, kernel_size=patch, stride=patch)  # patchify + project
        n = (img // patch) ** 2                                                 # 196 patches
        self.cls = nn.Parameter(torch.zeros(1, 1, dim))
        self.pos = nn.Parameter(torch.randn(1, n + 1, dim) * 0.02)              # learned positions
        layer = nn.TransformerEncoderLayer(dim, heads, dim_feedforward=4 * dim, activation="gelu",
                                           batch_first=True, norm_first=True, dropout=0.0)  # pre-norm
        self.blocks = nn.TransformerEncoder(layer, depth, enable_nested_tensor=False)
        self.norm = nn.LayerNorm(dim)
        self.head = nn.Linear(dim, n_classes)

    def forward(self, x):                                       # x: (B, 3, 224, 224)
        x = self.patch_embed(x).flatten(2).transpose(1, 2)      # (B, 768, 14, 14) -> (B, 196, 768)
        x = torch.cat([self.cls.expand(x.size(0), -1, -1), x], dim=1) + self.pos  # (B, 197, 768)
        x = self.blocks(x)                                      # (B, 197, 768)
        return self.head(self.norm(x[:, 0]))                    # [CLS] -> (B, 1000)

class ConvNeXtBlock(nn.Module):
    def __init__(self, dim, layer_scale_init=1e-6):
        super().__init__()
        self.dwconv = nn.Conv2d(dim, dim, kernel_size=7, padding=3, groups=dim)  # depthwise 7x7
        self.norm = nn.LayerNorm(dim)                           # normalises channels (NHWC below)
        self.pwconv1 = nn.Linear(dim, 4 * dim)                  # 1x1 conv written as Linear
        self.act = nn.GELU()
        self.pwconv2 = nn.Linear(4 * dim, dim)
        self.gamma = nn.Parameter(layer_scale_init * torch.ones(dim))           # LayerScale

    def forward(self, x):                                       # x: (N, C, H, W)
        r = x
        x = self.dwconv(x).permute(0, 2, 3, 1)                  # (N, H, W, C)
        x = self.pwconv2(self.act(self.pwconv1(self.norm(x))))  # per-pixel MLP
        return r + (self.gamma * x).permute(0, 3, 1, 2)         # back to (N, C, H, W)

print(sum(p.numel() for p in ViT().parameters()))              # 86,567,656
print(sum(p.numel() for p in ConvNeXtBlock(96).parameters()))  # 79,296
```

In practice load pretrained weights instead: `timm.create_model("vit_base_patch16_224", pretrained=True)` or `timm.create_model("convnext_tiny", pretrained=True)`, and fine-tune as in the transfer-learning lesson.

> [!TRY] Patchify is a convolution, and tokens grow fast
> ```python
> import torch, torch.nn as nn, torch.nn.functional as F
> x = torch.randn(1, 3, 224, 224)                                    # (B, 3, H, W)
> pe = nn.Conv2d(3, 768, kernel_size=16, stride=16)
> a = pe(x).flatten(2).transpose(1, 2)                               # (1, 196, 768)
> patches = F.unfold(x, kernel_size=16, stride=16).transpose(1, 2)   # (1, 196, 768): raw 16x16x3 patches
> b = patches @ pe.weight.view(768, -1).T + pe.bias                  # one Linear on each flattened patch
> print(torch.allclose(a, b, atol=1e-4))                             # True
> for res in (224, 384, 512, 1024):
>     n = (res // 16) ** 2
>     print(res, "tokens:", n, " score entries per head:", n * n)    # 196 ... 4096 tokens, 16.8M scores
> ```

## Pitfalls

> [!PITFALL]
> - Training a ViT from scratch on a small dataset and concluding "Transformers do not work for vision": use pretrained weights or a CNN.
> - Fine-tuning at a new resolution without interpolating the position embeddings (shape mismatch, or silently wrong positions if forced).
> - Mixing up patch size and token count: ViT-B/16 at 384 px has 576 tokens, roughly 3× the compute of 224 px, not 1.7×.
> - Comparing architectures trained with different recipes: a 2015-recipe ResNet versus a 2021-recipe ViT measures the recipe more than the architecture.
> - Using BatchNorm-era habits on ConvNeXt: it uses LayerNorm, AdamW with weight decay and stochastic depth; SGD with BN-style settings underperforms.

> [!DEEP] What vision-architecture experts know
> **Self-supervised pretraining made ViTs data-efficient.** MAE (He et al., 2022) masks 75% of patches and trains the ViT to reconstruct them; only visible patches go through the encoder, making pretraining about 3× faster. DINO and DINOv2 (Caron et al., 2021; Oquab et al., 2023) use self-distillation and give frozen features strong enough for linear probes, depth and segmentation. CLIP and SigLIP train ViTs on image-text pairs; most multimodal LLMs use such a ViT as their vision encoder.
>
> **Registers.** Darcet et al. (2024, "Vision Transformers Need Registers") found large ViTs repurpose a few low-information background patch tokens as global scratch space, producing high-norm artefact tokens in attention maps; adding a few extra learnable "register" tokens fixes it and improves dense prediction.
>
> **Scale erases the inductive-bias gap, both ways.** Smith et al. (2023, "ConvNets Match Vision Transformers at Scale") showed NFNets pretrained on JFT-4B with ViT-level compute match ViTs. With enough data and compute, architecture choice matters much less than scale and recipe; with little data, convolutional priors still win.
>
> **ConvNeXt V2 and friends.** ConvNeXt V2 (Woo et al., 2023) adds global response normalisation and masked-autoencoder pretraining for convnets (FCMAE). RepLKNet and SLaK pushed depthwise kernels to 31×31 and beyond. Hybrids (CoAtNet, early-convolution ViTs) use convs early for locality and attention late for global context: an early 3×3-conv stem alone stabilises ViT training (Xiao et al., 2021).
>
> **Why ViTs dominate foundation models anyway.** The Transformer is the same block across text, images and audio, so one infrastructure (FlashAttention, sharding, scaling laws) serves all, and image tokens can be fed straight into a language model. ViT-22B (Dehghani et al., 2023) showed vision Transformers keep improving at 22B parameters. For efficient edge deployment, convnets (or hybrids such as MobileViT/EfficientViT) remain common because convolutions are cheap and well-optimised on mobile hardware.

### Interview angle

"How does a Vision Transformer work?", "Why do ViTs need more data than CNNs?", "What is the cost of a ViT in image resolution?" and "What did ConvNeXt show?" are common for computer-vision roles. The strongest answers separate architecture from training recipe and quote token counts.

> [!INTERVIEW]
> "ViT-B/16 turns a 224 px image into 196 tokens with a stride-16 conv, adds [CLS] and learned positions, and runs 12 pre-norm Transformer blocks: 86.6M parameters, 98% of them in the blocks. It lacks locality and translation equivariance, so it needs large-scale or self-supervised pretraining or DeiT-style augmentation. ConvNeXt showed that 2.7 of the 5.9 points between ResNet-50 and ConvNeXt-T come from the recipe alone, and the rest from Transformer-inspired design without attention."

> [!REMEMBER]
> - ViT: patches (\( N = HW/P^2 \)) → linear projection (= stride-P conv) + [CLS] + positions → Transformer encoder.
> - Weak inductive bias: needs big data, self-supervised pretraining or strong augmentation; cost grows with \( N^2 \).
> - ConvNeXt: ResNet + modern recipe + Transformer-style design (patchify stem, 7×7 depthwise, inverted bottleneck, LN, GELU) = 82% with no attention.

### Check yourself
- How many tokens does ViT-B/16 produce for a 224×224 image, including [CLS]? :: (224/16)² = 196 patches + 1 [CLS] = 197.
- Why is the patch embedding equivalent to a convolution? :: A linear map applied to each non-overlapping P×P patch is a conv with kernel size = stride = P.
- Why did the original ViT underperform ResNets on ImageNet-1k alone? :: It lacks locality and weight-sharing priors, so it needs far more data (or strong augmentation/distillation) to learn them.
- Of ConvNeXt's 5.9-point gain over ResNet-50, how much came from the training recipe? :: About 2.7 points (76.1 → 78.8); the rest from architecture changes.
- What replaces attention in a ConvNeXt block? :: A 7×7 depthwise convolution for spatial mixing, followed by a 4× per-pixel MLP.

### Flashcards
- ViT :: Image → P×P patches → linear embedding + [CLS] + learned positions → Transformer encoder → classify from [CLS].
- Patchify stem :: Conv with kernel = stride = P: non-overlapping patches projected to tokens (ViT P=16, ConvNeXt P=4).
- ViT token count :: N = HW/P²; 224 px with P=16 → 196 tokens; attention cost grows with N².
- DeiT :: Data-efficient ViT training on ImageNet-1k: strong augmentation, stochastic depth, AdamW, distillation token.
- Swin Transformer :: Hierarchical ViT with shifted-window local attention; linear cost in tokens; strong detection backbone.
- ConvNeXt :: Modernised ResNet: AdamW recipe, (3,3,9,3) stages, 4×4 stem, 7×7 depthwise, inverted bottleneck, LN, GELU; 82.1% at 4.5 GFLOPs.
- LayerScale :: Learned per-channel multiplier γ (init ~1e-6) on each residual branch; stabilises deep ViTs and ConvNeXt.
- MAE :: Masked autoencoder: hide 75% of patches, reconstruct pixels; efficient self-supervised ViT pretraining.
