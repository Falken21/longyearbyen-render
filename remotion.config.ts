import { Config } from "@remotion/cli/config";

// Pelajaran Longyearbyen: frame pertama dunia fotoreal (kompilasi
// shader SwiftShader + muat tekstur) bisa melewati timeout bawaan
// 33 dtk di runner GitHub. Naikkan batas delayRender ke 240 dtk.
Config.setDelayRenderTimeoutInMilliseconds(240000);
