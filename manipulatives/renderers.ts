/**
 * Registers the seven renderers this build ships with, once, when this module is first loaded. Adding a
 * manipulative = one line here + one renderer component (spec §7); `gradeAnswer` already covers every type.
 *
 * Imported for this effect by the two screens that draw boards, the play screen (`shell/PlayScreen.tsx`)
 * and the first-launch warm-up (`placement/PlacementView.tsx`). Both are lazy chunks, so the renderers, the
 * Stage and the scene builders load with the first board a child opens, not with the map.
 */
import { registerRenderer } from "../player/registry";
import TenFrame from "./TenFrame";
import NumberLine from "./NumberLine";
import BaseTenBlocks from "./BaseTenBlocks";
import BalanceScale from "./BalanceScale";
import Counters from "./Counters";
import MakeTen from "./MakeTen";
import FactRecall from "./FactRecall";

registerRenderer("ten_frame_build", TenFrame);
registerRenderer("number_line_jump", NumberLine);
registerRenderer("base_ten_compose", BaseTenBlocks);
registerRenderer("balance_equation", BalanceScale);
registerRenderer("compare_quantity", Counters);
registerRenderer("make_ten", MakeTen);
registerRenderer("fact_recall", FactRecall);
