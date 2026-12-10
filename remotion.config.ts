import { Config } from "@remotion/cli/config";

// Frame pertama dunia fotoreal (kompilasi shader SwiftShader + muat
// tekstur) bisa melewati timeout bawaan 33 dtk di runner GitHub
// (Bagian 2 gagal 11 Des 2026). Naikkan batas delayRender.
Config.setDelayRenderTimeoutInMilliseconds(240000);
