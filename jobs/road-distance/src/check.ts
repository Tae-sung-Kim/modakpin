// 이 컴퓨터에서 OSRM이 실행되는지만 본다. 라이브러리는 import할 때 올라간다
import "@project-osrm/osrm";
import { runTool } from "./tool.ts";

runTool("osrm-extract", "--version");
