# Swim Dynasty — 游戏开发设计 / Developer design

## 1. 项目定位 / Vision

离线 NCAA 女子游泳教练经营游戏。玩家安排训练、培养运动员、排阵并参加比赛，长期目标是建立自己的王朝。真实公开成绩作为历史基线，游戏成长与现实记录严格分离。公开代码与独立数据采集系统分离；公开演示包使用虚构数据。

## 2. 当前状态 / Current documented status

依据现有 README 与双语 HTML 设计页：已提供中英文离线界面、浏览器存档、三组周训练、泳池和 dryland、减量、助教建议、模拟成绩与疲劳、个人和接力排阵、赛季及比赛数据包导入。比赛包支持历史结果对照；P0 跨季预测按年级离队、承诺入队及秋季基线计算 13 个个人项目与 5 个接力项目，尚不包含正式资格、预赛、跳水。上述为仓库文档记录，未在本次独立运行验收。

## 3. 本阶段目标 / Next milestone

从 2026-09-18 开档，逐周模拟多校及高中选手成长，推进至 2028 秋季并继续到 2029 春季 NCAA。每赛季暂只模拟 NCAA Championships。2028 秋季入学者首次常规 NCAA 为 2029 春季。保留已有 P0 预测功能，不把预测等同于完整跨季存档。

本阶段维持现有 P0 已知承诺入队的预测，完整王朝模式采用第 12 节动态招募设计。动态招募、转会和奖学金尚未实现；教练变动、NIL 和复杂关系事件留待后续。

## 4. 数据范围与来源 / Data

- 以 2026 NCAA 女子 D1 A/B 决赛选手、接力学校及各项目全国前 30–50 名候选者为建议初始池；补充重点学校相关阵容和 2027/2028 承诺。实际覆盖根据数据审计决定，不宣称全 NCAA 覆盖。
- 优先复用现有 ARM 数据；补充官方 NCAA 赛果、学校 Athletics 名单和招募公告、SwimCloud、可核验官方成绩。记录来源、比赛日期、公开可获得时间、采集日期及缺失情况。
- 逻辑实体：Athlete（稳定 ID）、Performance（项目、泳池、时间、出处）、Commitment（学校、入学年、承诺日期）、Team、RosterMembership（起止、资格）、SimulationState。先检查现有 schema，避免重复建表。
- 固定开档数据版本；基线仅采用开档时已公开的成绩。未来真实 PB 不覆盖模拟状态。SCY/LCM/SCM 分开，转换标记估算。承诺信息同样记录时间；开档后已知承诺若用于固定情景，明确标为回顾式情景输入，不冒充开档已知信息。
- 不公开原始第三方数据库、凭证、私人资料或内部网络配置；核实数据再分发权利。

## 5. 统一成长引擎 / Shared growth engine

Stanford 由玩家安排训练，自动推进时使用选定模板；对手大学由 AI 生成周训练；高中选手采用简化俱乐部模板。三者尽量复用已有训练结算与成绩引擎，不为对手另设固定年度提升百分比。高中与大学阶段可有不同经校准的参数。

模板：短距离、中长距离、技术、均衡；根据项目、能力、潜力、适应性、负荷、恢复选择。允许停滞、退步与少数突破。先测逐周结算性能，必要时才批量优化；优化须验证与逐周结果一致性。

真实 PB、当前模拟能力、模拟 PB、近期成绩、累计成长分别保存。历史 PB 已含原有能力，不重复加成。新生入队保留高中成长，切换训练策略而不重置。随机种子与状态持久化。

## 6. 跨季生命周期 / Lifecycle

2026–27：现有大学队员与高中候选者共同成长，2027 NCAA 后处理资格与离队。
2027–28：2027 届入队，2028 届继续高中训练，2028 NCAA 后更新阵容。
2028–29：2028 届入队，继续成长至 2029 NCAA。

资格与毕业并非完全等价；首版按年级简化时明确限制。未入学者不得代表大学参赛。自动推进调用正常周结算，避免重复结算，保留独立存档或分支、可复现随机状态。目标日期包括年度 NCAA 与秋季入学。

## 7. NCAA 年度比赛 / Annual championship

从当季模拟实力重新筛选参赛者，不固定沿用 2026 决赛名单。逐步实现资格、个人项目限制、预赛、A/B Final、13 个人及 5 接力计分。首版简化资格须明确标注。无跳水时称 Swimming-only Standings。统一模拟成绩引擎考虑能力、疲劳、恢复、减量及随机发挥；校验 SCY 历史分布和纪录，纪录不是绝对硬上限。

历史挑战可在当场结算读取该场真实对手赛果，赛前不可见；自由王朝模式对手也模拟成长，两者明确区分。

## 8. 长期模型 / Long-term design

五层运动员档案：Ability、Traits、State、Skills、Profile。健康与疲劳独立；人际相性独立保存；真人心理、资助等未知信息不得伪装为事实。训练容量有限，恢复与专项培养有取舍；研究解锁方法，再经个人训练获得技能。教练六维：训练、战术、招募、管理、科研、沟通；未来支持委任成长、留任、转会、承诺履约、预算及设施。上述属于长期设计，非当前实现承诺。

## 9. 校准与报告 / Calibration and reports

利用可用历史数据按高中/大学年级、项目、初始水平估计年度成长分布，考虑停滞、退步、缺失与选择偏差；历史数据用于统计校准，不泄漏个体未来结果。参数尚未确定。

年度报告：运动员基线、模拟 PB、成长；球队离队/入队、项目深度、接力、积分及排名；模型成长分布、异常成绩、数据覆盖。比较 Stanford 与对手、高中与大学成长。

## 10. 实施与验收 / Implementation and acceptance

1. 审计现有代码、数据包和 ARM 数据覆盖。
2. 建立候选池与可追溯基线，导入承诺。
3. 扩展共享训练引擎与自动训练、高中成长。
4. 实现跨季阵容与可复现自动推进。
5. 扩展年度 NCAA 比赛及报告。
6. 历史校准与回归测试。

验收：相同存档、策略、种子可复现；无未来 PB 泄漏、重复结算或入学重置；毕业离队及入学正确；对手与玩家共用成长机制；长期成绩分布合理；2029 NCAA 体现 2028 新生。未确定参数、正式资格规则及数据覆盖须显式记录。保留现有运行功能，优先增量开发。

## 11. 协作 / Collaboration

本文件为详细开发设计；[中文游戏介绍](design.zh.html) 与 [English game design](design.en.html) 保留玩家向摘要。实现状态须随代码验收更新，规划不等于已完成。社区贡献应通过可审查的变更与测试，避免提交私有数据。


## 12. 动态招募设计 / Dynamic recruiting design

本节是已讨论的设计及待定提案，尚未实现。完整王朝模式中，高中候选人的大学去向由存档中的招募竞争决定。离线包里的真实承诺用于识别候选人和入学届别，不能直接决定她在游戏里的学校；候选人入学前不能代表大学参赛。现有 P0 预测继续沿用其已知承诺的简化方式，界面应说明两种模式的差异。

### 已商定的方向

- 所有大学开局有相同的年度招募经费和奖学金美元预算，后续增减机制另议。教练每周体力有限，不能无限联系候选人。对手使用同样的资源约束。
- 按美元计算各校奖学金成本。公立大学区分州内和州外，私立大学使用统一费率。费用表按学年记录学费、必要杂费、住宿餐饮、书本及其他生活费用，保存官方来源、估算口径和适用年份。游戏中的全奖覆盖学费、必要杂费、食宿、书本及学校预计的合理生活费用，以所选学年就读成本口径计算。完整成本中交通、保险等项目的具体处理仍需按统一口径核对。
- 已有队员的游戏内模拟资助根据成绩、项目深度等初始化，明确标注为估算。未知的真实合同、家庭财务、性格和关系不得作为事实写入。游泳和跳水共享名单及奖学金预算，尚未模拟跳水训练时仍保留跳水队员占位及模拟资助。
- 每年分别计算预算：年度池减去该年度留队合同与已接受的新生承诺。为未来入学的候选人按入学年份预留，并按合同约定记录未来各年支出；毕业、转出或合同到期后才释放相应年度额度。队员尚未接受的报价及多年期限如何预留待讨论。
- 球队基本名单上限为女子游泳与跳水共 30 人，名单豁免和联盟差异单独配置，不把 SEC 男子 22 人上限套用于女子。校队无跳水队员时可将位置用于游泳。开档超额、规则例外及校验时点待处理。
- 有竞争力的多个个人项目、预计入学当年的阵容深度及自由泳或混合泳接力价值一起展示。单项潜力不简单累加：个人比赛受项目上限限制，同一队员不得重复占同一接力位置，接力按实际组合比较增益。对本队的价值使用游戏内已知和模拟数据。
- 候选人可能重视训练方向、出场机会、学术、地理、个人关系和家庭负担等不同因素。对手学校主动招募并消耗相同类型资源，最终去向由游戏内双方决策决定。重点模拟 16 校，候选人可以选择校外学校或暂时未决定，无需建立所有 D1 队伍的完整模型；不以真实个人去向为拟合目标。同俱乐部现队员可按关系及本人意愿帮助联系或提供信息，效果不保证。
- 名额不足时，教练可与队员沟通转会，或与尚未入学的候选人商量延后一年入学。转会须由队员和接收学校决定，gap 年须经候选人同意；已做出的承诺变更会影响信任和后续招募，并遵守合同保障。到期离队、已接受招募和位置预留应按生效日期计算。

### 玩家界面 / Player-facing design

候选人列表按行展示姓名、多个有竞争力项目、对本队个人项和接力的价值、年度全奖估算成本、教练可调整的奖学金比例，以及由此产生的年度支出。顶部显示当年可用预算、目标入学赛季预计余额和名单占用。玩家可以查看成绩与比赛日期、项目深度、估算明细、候选人兴趣和待核实信息。

州籍应是单独字段。高中或俱乐部所在地只是线索；未知时先使用州外费用估算并标记待核实，国际生也需明确分类。全奖成本按费用表估算，比例乘以该成本得到年度支出；球队资助、队员自付与其他来源要分开记录，避免重复扣减。公布的就读费用用于可解释的游戏估算，学校内部实际结算未确定。未来年度费用预测与涨幅参数应标明假设。

### 时间线、合同与截止日期 / Timing, agreements and deadlines

- 官方访校从高中 11 年级开始时开放，初版按该年 8 月 1 日处理；队员可以口头承诺。口头承诺与正式签署分开记录。游戏通常将 11 年级的口头承诺作为双方已有较明确条件的关键节点，12 年级签约沿用这些条件；正式签约前双方仍可能重新考虑或改变条件。
- 12 年级 8 月起可发书面资助报价，正式签约从当年 11 月第二个星期三开始。签约日期每年计算，允许晚于首日签约；签署后其他学校原则上停止招募联系，解约或例外另行处理。这里用运动资助协议的名称。实际活动窗口、年届适用范围和例外以规则版本为准。
- 奖学金可一年一签，也可按教练意愿和候选人吸引力提供多年承诺，例如四年。合同逐年记录比例、覆盖范围、估算金额与保障条款。一年合同每年评估，通常续约且不降低；多年合同按承诺预留预算。仅凭伤病或竞技表现不能让模型自动削减受保障资助，其他法律和协议例外以可配置规则处理。
- 口头承诺记录学校、奖学金比例、入学年份、预计合同期限、是否提供伤病保障及双方约定的其他条件，按预计入学及后续合同年限预留名额与预算。允许开出超过可用资源的口头条件，但须显示最坏情况下的名额和预算缺口，正式签约前解决。未获保证的兴趣表达不预留资源。
- 正式签约前，教练可以提议改变口头条件，例如推迟入学、要求达到明确项目成绩标准、调整奖学金或撤回。候选人可接受、拒绝、重新谈判或改投其他学校。改条件可影响信任、球队声誉和俱乐部关系；这些后果与原承诺明确程度、变更理由和沟通方式有关，参数待校准。
- 队员在口头承诺后、签约前也可改变去向（flip commitment）。兴趣变化、竞争报价、教练变更及学校更改承诺均可影响选择。转向新学校时释放原校口头预留并按新决定更新资源；正式签约后按签署协议及适用规则处理。
- 条件性承诺的成绩标准记录项目、泳池制式、成绩、截止日期和适用后果；不以单一主项衡量所有候选人。gap 年的训练、资格和资源占用仍待讨论。
- 教练可给候选人设定答复截止日期，促使双方在时间压力下决定。候选人可能接受、拒绝、要求延期或因压力损失好感并退出；强弱与实际结果由意愿、其他报价、距离截止时间和个性等游戏内状态影响。截止日期与法律规定的签字时间分别记录，口头接受不会伪装成正式签约。
- 用户分享的现实经历可作为机制灵感，不把真实运动员的合同或伤病条款写入公开数据。现有队员默认资助均为游戏估算。

规则依据：[NCAA 官方访校规则](https://web3.ncaa.org/lsdbi/reports/getReport/90008)、[NCAA 书面报价规则](https://web3.ncaa.org/lsdbi/bylaw?refDate=20261022&ruleId=797)、[NCAA 签约日与签后联系](https://www.ncaa.org/eligibility-center/recruiting/)、[NCAA 资助保障](https://www.ncaa.org/student-athletes/student-athlete-experience/core-guarantees/)。

### 信用、关系与长期影响 / Trust and lasting consequences

这是招募玩法的特色设计，目标是让每次沟通和承诺对个人、俱乐部及大学关系产生持续但可以修复的影响。用户分享的真实经历为设计提供灵感，真实事件的原因、传播范围和各方心理不作为已核实事实导入。开档时未知关系应标记未知或以明确标注的模拟值初始化。

- **个人层面**：每位候选人及现役队员分别记录对教练和学校的信任、承诺经历以及对名额和资助稳定性的重视。教练撤回承诺、降低资助、临时增加达标条件或要求 gap 一年，都应按合同保障及双方协商结果评估影响。提前沟通并获得对方同意可以减轻伤害，但不保证没有影响。
- **俱乐部层面**：俱乐部对学校及教练分别保存模拟关系。相关队员或家庭的经历可能影响同俱乐部其他候选人的初始信任、联系意愿与对保证条款的要求。信息传播有范围、延迟和不确定性，不默认所有人得知或态度一致。队员、家人或俱乐部也可能对同一事件持不同态度。
- **大学层面**：学校有长期招募声誉，教练有独立信用；教练换校时保留个人信用，学校保留自身记录。多次类似事件、队员遭遇和事后处置可逐渐影响声誉。对手候选人对事件的敏感度不同，尤其是担心队内位置和未来资助稳定性的队员，可能更重视学校的履约记录。声誉影响兴趣和谈判，不能成为绝对禁招。
- **事件与传播**：记录事件时间、参与者、原承诺、变更、各方选择、原因、结果、相关学校和俱乐部，以及哪些人何时以何种确定程度得知。按已知信息计算态度，避免未来事件泄漏。明确区分真实来源、玩家决定和游戏生成的模拟事件。
- **可解释与修复**：候选人面板以简短原因显示已知影响，例如“俱乐部对上次承诺变更有顾虑”。教练可沟通、给出更明确保障、兑现后续承诺，并随时间逐步恢复信用；候选人不一定接受。不得通过付费或单次行动瞬间清空历史。
- **公平归因**：区分教练单方反悔、双方同意变更、候选人主动 flip、学校先改变条件后队员离开，以及入学或资格条件未满足等情况；不得把正常转会或 flip 自动视为失信。事实不明时保留不确定性，不自动归罪某一方。

初版实现建议：先做事件记录、个人信任、俱乐部—学校关系和学校／教练信用，再让候选人决策读取这些值；传播概率、衰减、可见信息和修复幅度均作为待校准参数。验证一次事件只结算一次、保存重载后状态一致、转会或教练换校后关系归属正确，以及不同候选人不会被强制赋予同一种反应。

### 互动流程 / Recruiting flow

初步候选名单 → 联络和考察 → 了解诉求、兴趣及关系 → 商议奖学金和位置 → 双方决定 → 按入学年份兑现。电话、看比赛、访校等活动消耗不同的预算与体力；具体费用、信息揭示、竞争与成功概率均需校准。承诺后的维护和变更规则待确定。

### 待讨论和校准 / Open decisions

1. 开局年度美元预算、初始队员资助分配，以及各校在相同预算下能否容纳既有名单。
2. 全奖的交通、保险等成本项目、其他资助如何叠加，以及学校内部结算修正。
3. 真实候选人信息不足时如何建立州籍、俱乐部关系和候选池；未知资料保持未知，不虚构为事实。
4. 超额口头报价的预警阈值、口头承诺变更的声誉影响及正式签约前解决缺口的具体流程。
5. 每周体力消耗和恢复、各项行动的费用、AI 报价与截止日期策略及候选人决策参数。
6. 30 人名单的生效时间、开档已超额球队、指定豁免身份、跳水占位与未来入学冲突的处理。
7. gap 年训练、资格和重新决定去向，转会发起与接受流程；当前四年或五年资格情景应如何影响规划。
8. 界面多项目潜力与接力价值的具体算法，以及未确定成绩的可解释标记。
9. 完整王朝模式如何从旧存档和固定承诺预测迁移，以及实际未收集到的候选人如何影响竞争。
10. 信用传播的可见程度、时间与强度，何种证据足以触发俱乐部层面影响，以及通过何种行动和时间修复。

验收应覆盖州内外成本、多人报价与跨年度预算、30 人名单和跳水占位、延迟入学及双方同意的转会、多面手个人项目上限与接力组合、AI 使用相同资源、日期限制和存档重载后状态一致。参数和模拟资助均须清晰标注。

## Coach abilities and experience — proposed / 教练能力与经验（设计，尚未实现）

主教练与副教练使用相同的分类能力，不互为能力上限；职位只决定职责和招聘资格。能力包括训练、招募和球队管理，后续可扩展；100 是优秀教练的参考点，110–120 为罕见的顶尖水平，255 仅为数据上限而非正常成长目标。具体分布、潜力和数值效果待校准，不推断真实教练的私人能力。

各类别的工作分别积累经验和熟练度；副教练初始效率暂议为 0.75，随相应经验增加而递减式接近 1，训练经验不自动提升招募效率。能力与熟练度分别记录，避免将同一进步重复计入；二者如何共同作用以及主教练初始熟练度尚待测试。不同人具有不同成长速度、强项与潜力；能力可以超过 100，副教练可以在某项胜过主教练，也可能被聘为主教练。职位变化不自动重置或提升能力。初始数值、潜力可见性、跨队招聘和长期负荷仍属未来设计。

Head and assistant coaches share the same category-specific ability scales; neither role caps the other. Proposed categories include training, recruiting and team management. A score of 100 is a reference for an excellent coach, 110–120 is exceptionally rare, and 255 is a storage ceiling, not a normal development target. Distributions, potential and effects require calibration; no private real-world abilities are inferred.

Work earns experience separately in each category. Assistant proficiency is proposed to start at 0.75 and approach 1 with diminishing returns as relevant experience grows; training work does not grant recruiting proficiency. Record ability and proficiency separately and calibrate their combined effect to avoid double-counting growth; head-coach starting proficiency remains undecided. Coaches can differ in strengths, growth and potential, exceed 100, outperform their head coach, and move into head-coach jobs without automatic ability changes. Initial values, potential visibility, hiring and long-term workload remain future work.

## School objectives, head-coach contracts and staffing / 校方目标、主教练合同与团队

以下为未来设计，除现有球队预算外尚未实现。广泛撒网与重点跟进是主教练可选择、可结合球队缺口及财力调整的策略；不得由校方目标强制代替玩家决策。电话只占用教练工时，不单独收费；访校等真实支出仍计入球队预算。

校方可提出年度或多年目标及相应球队预算和主教练工资，例如三年内争取 NCAA 前三或冠军。教练可以协商目标、预算、薪资和年限；校方可能同意、反提条件或寻求其他候选人，不保证增加资金。年度评审应考虑距目标的进展与合同约定；主教练合同每年一签、每年评审；谈不拢时先执行临时妥协方案，学校启动招聘。主教练工资由校方另付，不占球队统一预算。

简化规则下，主教练在球队预算允许时自行招聘或解雇副教练，副教练工资计入球队预算。今后建立教练人才市场，供校方招聘主教练及主教练招聘助教；教练能力、分类经验、合同与去留相互关联。解雇结算、人才供给和教练自身意愿尚待设计，不假定可以无代价解雇或保证录用。

Future design only, except the existing team budget: head coaches choose broad or focused recruiting based on team needs and resources; school objectives inform but do not override player decisions. Phone calls cost coach time but no separate money; visit and other real expenses remain in the team budget.

The school can propose annual or multi-year performance targets, budget and head-coach salary, such as an NCAA top-three finish or title within three years. Coaches can negotiate targets, budget, pay and term; the school may agree, counteroffer or look elsewhere. Annual reviews assess progress and contractual terms; head-coach contracts last one year and are reviewed annually. If negotiations fail, a temporary compromise applies while the school recruits a replacement. The school pays head-coach salary outside the team budget.

Under the simplified rule, the head coach may hire or dismiss assistants within the team budget, which pays assistant salaries. A future coaching market supports schools hiring head coaches and head coaches hiring assistants, with category abilities, experience, contracts and moves linked. Severance, supply and coach preferences remain undecided; free dismissal and guaranteed acceptance are not assumed.


## 2026-12-09 agreed scope / 2026-12-09 已确认范围

主页设置招募、训练、学校、教练团队四个主要入口；数据包、存档和语言切换仍可使用。首期学校体育部与教练团队共用预算、人员、日历及统一存档。学校每年评审并谈判下一年主教练工资、球队预算和目标；多轮谈判未达成时先执行临时妥协，学校启动主教练招聘。主教练工资由校方另付，助教工资从球队预算支出。年度谈判、暂定评审、临时协议及基础换帅可玩；跨校教练市场仍待开发。

初始助教人数沿用各校数据包中现有游泳助教人数，明确排除仅负责跳水的人员；能力和姓名使用虚构 NPC，初始能力总值相近而专长不同，绝不暗示真实教练能力。主教练在预算允许的范围招聘、解雇、安排助教；助教可以负责训练和招募，不参与学校谈判。共同参加训练或访校逐人记录实际工时；训练帮助随有效参与人数递减，能力、熟练度与工作经验按类别分别计算并保持待校准。本队内部提拔已可玩；助教跨校转会属于后续人才市场。

The home screen has four primary entries: Recruiting, Training, School and Coaching Staff; pack, save and language controls remain available. Both modules share the budget, staff, calendar and save. Each year the school reviews and negotiates head-coach salary, team budget and performance targets; failed negotiations lead to a temporary compromise while the school recruits. Head pay is separate; assistant pay comes from the team budget. A first playable version provides annual offers, counteroffers, provisional reviews and a temporary compromise; basic head-coach replacement is playable, while a cross-school market is future work.

Initial assistant counts follow the existing school swimming staff in the data pack, excluding diving-only coaches. Fictional NPC names and abilities are used; initial ability totals are comparable but specialties differ and do not imply real coaches' abilities. The head coach hires, dismisses and assigns assistants within budget. Assistants may work in training and recruiting, but do not negotiate with the school. Each participating coach records actual group training and visit hours. Training benefits have diminishing returns; category-specific ability, proficiency and experience need calibration. Internal promotion is playable; assistant transfers between schools belong to the future coaching market.

## Annual recruiting and roster continuity goals / 年度招募与阵容延续考核

**已商定的设计；年度谈判与考核的基础版本已实现，完整信用及教练市场仍待开发。** 主教练每年一签、每年评审，但学校同时考核当季 NCAA 游泳成绩、未来届别招募与阵容延续、承诺履行与信用。2026 年招募、2028 年入学的队员，可以在 2027 年评审时以招募进展及预测贡献纳入评价，不必等到 2029 年比赛。年度目标由校方与教练结合球队情况、现有预算和可实现性谈判；权重、指标与阈值尚待校准，不保证招募或续聘。

招募目标重视候选人与本队个人项目、接力及未来缺口的匹配，而非机械要求各校瓜分排名靠前的人；前十等高排名目标可以作为双方约定的挑战或加分项，不是所有学校统一的强制指标。电话和访校为过程记录，不等于招募成功。预算可兑现的口头承诺、仍在竞争中的明确进展与最终落选分别评价；在谈候选人不能算成承诺。教练为冲指标做出无法兑现的承诺、反悔或强迫改变条件，应结合事件归因与既有信用规则评估，不得先计满分再无后果。

阵容延续按未来各项目及接力的预测竞争力衡量：考虑即将离队的队员、现有队员递补、2027 新生、2028 承诺生、入学时间及预算约束，避免把一名多项目队员的损失或接力价值重复计算。已确认的第五年留队计入相应年度并保留资助成本；未确认只显示为可能缓解缺口。模拟成长与入队贡献存在不确定性，不伪装为已实现成绩。校方年度评审同时考虑目标差距、进步、人员变动、招募进展与兑现承诺，影响续聘、下年工资与预算谈判。接近目标与明显落后应有区别；接受短期下滑的重建目标可以与校方明确约定。失去目标的过程不自动归咎于教练。所有具体评分权重、效用、信息可见性和评审界面留待开发与试跑。

**Agreed design; a basic version of annual negotiation and review is playable. Full trust and the coaching market remain future work.** Head-coach contracts and reviews are annual, but the school also evaluates current NCAA swimming performance, future recruiting and roster continuity, and fulfillment of commitments and trust. Progress recruiting the class entering in 2028 may be considered at the 2027 review using projected contributions; the school does not wait for the 2029 championship. Goals are negotiated using team needs and available funding; weights and thresholds remain uncalibrated, and neither commitments nor renewal are guaranteed.

Recruiting goals value fit for individual events, relays and future needs; a top-ten goal may be a negotiated challenge or bonus, never a universal quota. Calls and visits are process evidence, not successful recruiting. Evaluate financially supportable verbal commitments, concrete ongoing pursuits and lost candidates separately; an undecided candidate is not a commitment. Unrealistic promises, reversals or coerced changes are assessed using the existing responsibility and trust rules, rather than rewarded without later consequences.

Continuity evaluates projected event and relay competitiveness after departures, existing swimmers filling in, 2027 entrants, 2028 commitments, entry dates and budget constraints, avoiding double counting versatile swimmers and relay value. Confirmed fifth-year returns count in the appropriate year with scholarship costs; undecided returns are only possible relief. Growth and future contribution are uncertain simulations. Reviews consider distance from targets, progress, roster changes, recruiting and promises; they inform renewal and the next negotiation. Near misses differ from major shortfalls, and rebuilding can explicitly allow a short-term decline. A missed target is not automatically a coach's fault. Weights, utility, visible information and UI require future development and testing.


### 本地基础版本与已知限制 / Local foundation and limitations

学校页可谈判一年期工资、预算、NCAA 名次、该赛季所评估届别的承诺人数和阵容延续目标。每轮由主教练花两小时；校方可接受或还价，三轮未果可接受临时协议并标记学校寻找继任者。初始预算 200 万美元，协议预算通过现有球队预算与助教工资、招募、训练及统一存档联动。上一年度评审按可用证据逐项列示，资料缺失为暂定，可在补充证据后更新；可用评审结果会影响下一年度校方工资和预算初始方案。

2028 届使用离线包中的候选人；从 2027 年 6 月起，2029 届及以后按存档种子生成虚构候选人。相应届别可用于年度评审，已确认的第五年留队、新生和已承诺候选人纳入阵容预测；接力按四名不同运动员的各棒成绩单独预测，缺少数据的接力待核。未建模的届别不按失败计分；目前仅 2029 NCAA 有可读取的正式模拟结果，其余可使用明确标注的模拟自测预测。基础信用、替任招聘和换帅已实现，完整责任判定和跨校教练市场仍待开发。参数为测试假设，并非现实数据。

The School page offers one-year salary, team budget, NCAA rank, negotiations over commitments and roster continuity for the cohort evaluated that season. A proposal uses two head-coach hours; the school accepts or counters, and after three unsuccessful rounds an interim agreement marks a replacement search. The initial $2 million budget flows through the existing team budget, assistant payroll, recruiting, training and unified save. The annual review reports each available component, remains provisional when evidence is missing, and can be updated. Available review results affect the school's initial salary and budget proposal for the following year.

The 2028 class uses imported prospects. From June 2027, the save seed generates fictional prospects for 2029 and later. A modeled cohort can contribute to annual review evidence. Confirmed fifth-year returns, incoming swimmers and committed prospects contribute to roster projections; relay contributions are assessed using four distinct swimmers and available leg marks; incomplete relays remain pending. Unmodeled classes are not treated as failures. The simulated 2029 NCAA result is readable; other years may use a clearly labeled trial projection. Basic trust incidents, replacement hiring and head-coach transitions are playable; detailed responsibility and a cross-school coaching market remain future work. Values are provisional game assumptions.


### 赛季中关注、信用和换帅 / In-season oversight, trust and coaching changes

校方除了年度评审，也在赛季中追踪招募承诺和信用；完成训练后，使用本队自测、其他队已知成绩及模拟训练生成临时名次预测。对手自测按本队同周的整体状态估算，所有结果均是 16 校内的估算，不代表正式 NCAA 名次。校方对排名、招募、接力或信用提出关注时，可与主教练开会，消耗主教练两小时；主菜单显示未解决的关注。持续多周的多项关注并经过讨论，可能启动校方换帅招聘；有 associate 时由校方优先安排临时代班。

游戏中主动撤销尚未入学队员的承诺会记录球队、教练、个人和已知俱乐部的信用事件，影响后续招募联系及年度考核；若数据包缺少俱乐部，可由玩家填写，未知时不推断；没有事件不代表对现实中任何人的评价。年终评审包含接力延续和该年度信用；没有完整接力棒次或正式比赛结果时显示待核或暂定。模拟自测预测不能冒充正式比赛。

谈判长期未达成或持续关切可启动校方招聘，至少四周后校方可聘用虚构外部候选人或留任代理教练；新主教练下周一上任。如果校方因执教表现更换玩家，玩家在上任当天转为观战，不会接管新主教练。提拔后助教工资按实际任职时间结算，已完成访校记录保留，未来访校人员同步调整；原有球队承诺和预算继续有效。当前候选池只是可玩的基础版本，尚无跨校自由流动或完整教练职业市场。第五年预测历史没有逐日版本，回看旧年度可能受后续更改影响；各评分权重仍待校准。

Besides annual reviews, the school monitors recruiting commitments and trust during the season. After training, it derives a provisional ranking from the player's trial results, other teams' known marks and simulated training. Opponent trials use the player's overall same-week form as an estimate. This compares only the 16 modeled programs and is not an official NCAA ranking. Rank, recruiting, relay or trust concerns can lead to a two-hour head-coach meeting; open concerns appear on the main menu. Multiple persistent concerns following a meeting can initiate a head-coach search; the school first considers an associate for the interim role.

Revoking a commitment before entry records a simulated school, coach, individual and known-club trust incident, affecting subsequent recruiting contact and the annual review. The player may enter a missing club; an unknown club is never guessed. An absence of incidents is not a judgment about real people. Annual reviews include relay continuity and season trust; incomplete relay data or missing official results remain pending or provisional. Trial projections are never labeled as official results.

Failed negotiations or persistent concerns can open a school search. At least four weeks later, the school chooses between a fictional external candidate and the interim associate; the new head coach starts the following Monday. If the school replaces the player for performance, the player switches to spectator mode on the start date rather than taking over as the new head coach. Assistant payroll is prorated, completed visit history is kept and future visit staffing is updated. Team commitments and budgets remain. The shortlist is a playable foundation, not yet a complete cross-school career market. Fifth-year projections are not date-versioned, so a later change may affect a historical review. All weights remain provisional.


### 2028–29 年度评审与校方预算 / 2028–29 review and school budget

如果存档没有相应届别目标，招募、未来阵容与接力延续不作为零目标自动通过，也不作为失败。仍考核可用的当季 NCAA 名次和信用。评审定稿需有效的已结算锦标赛名次、信用分，以及已建模届别所需的阵容和接力证据；否则仍为暂定。Virginia 开档校方名次目标为第 1 名；该目标是游戏设定，可由教练谈判。未来可以在取得可靠赛会结果后考核个人冠军、接力冠军和得分深度，目前不会凭空计分。

下一年校方预算初始方案按有证据的评审项目加权，名次权重 4、信用 3、招募／阵容／接力各 1。接近目标按半分，得分相对 70% 基准换算为预算变化，每一万美元取整，初始预算仍为 200 万美元。欠缺的项目不计分，暂定评审可更新；谈判后的实际合同预算由球队费用系统使用。学校信用和现任教练信用分别保留，换帅不抹除学校信用历史。

When a save has no applicable cohort targets, recruiting and future roster and relay continuity are pending, not automatic passes or failures. Available NCAA rank and trust are still evaluated. A final review needs a valid settled championship rank, a trust score and, where the cohort is modeled, roster and relay evidence. A projected rank or missing evidence keeps it provisional. Virginia opens with a first-place target as a game assumption that the coach can negotiate. Individual titles, relay titles and scoring depth are future options once reliable meet evidence exists.

The school's next opening budget proposal weights available review evidence: rank 4, trust 3, and recruiting, roster continuity and relay 1 each. A near miss earns half credit. The weighted score relative to 70% adjusts the $2 million base budget, rounded to $10,000. Missing evidence is excluded, a provisional review may be updated, and the negotiated contract funds the existing team budget. School and incumbent coach trust remain distinct after replacement.

## 特技培养与教练层级 / Skill development and coaching hierarchy

**已商定方向；特技数值、效果和解锁条件尚待设计和测试。** 教练特技与队员特技均为后天可发展的能力，与基础能力、性格、状态和经验分开保存；不得把真实运动员的未知特技伪装成事实。教练可通过研究、专项工作、实践和进修培养训练、技术分析、招募及管理等专长；队员可通过符合自身需要的专项训练培养出发、转身、潜泳、冲刺配速、接力交接等能力。具体项目、适用条件和实际效果需要逐项校准，不设万能特技或保胜效果。

每项培养占用教练工时；运动员训练还要占用该队员的训练容量并受疲劳、恢复、赛历和健康约束。教练能力和已有特技影响培养效率，但有递减收益，不能替代运动员自身练习。技能解锁、练习进度、能力变化、采用中的安排及其日期均进入统一存档；赛季交接后保留，比赛只调用赛前已获得的效果，禁止使用未来信息。玩家可查看培养目标、预计时间、训练与招募的取舍以及当前进度；效果用可解释的区间呈现，具体成长与表现保留不确定性。离线对手应遵循相同资源与信息规则。特技系统目前属于设计，不代表已实现。

主教练下设最多两名 associate 教练，再下设 assistant 教练；人数沿用既有队伍规模，缺少 associate 时可由主教练任命。职级初始效率、工资及薪资范围均是虚构的游戏参数，不代表现实合同。主教练在球队预算内决定副教练聘用、工资、升降职和解雇；任命与工资变化按生效日期保存，历史工资按在职天数计入各年度预算。高级职级可有更高起始效率，个人专项、经验和成长仍可使助教超越高级教练或主教练。

与主教练谈判破裂或校方启动换帅时，优先从现任 associate 中任命临时代理，同时启动对外招聘；没有合适的 associate 时使用明确标记的临时安排。代理期不得把同一人的工时和训练贡献重复计算，工资和权限按任职时段记录。校方在搜索完成后比较代理人与外部候选人并决定正式任命，球队承诺、预算、存档和历史信用保持连续。当前校方决策是待校准的简化规则：比较训练、招募和管理能力，并给熟悉球队的代理人一定延续性优势；不是完整的招聘市场。跨校教练人才市场、人员流动与更复杂的聘用谈判属于后续模块。

**Agreed direction; skill effects, numbers and unlocks need design and testing.** Coach and swimmer skills are learned abilities stored separately from base ability, personality, condition and experience. Unknown skills of real athletes must never be presented as fact. Coaches develop training, technical analysis, recruiting and management specialties through research, practice, assignments and education. Swimmers develop skills appropriate to their needs, such as starts, turns, underwater work, pacing and relay exchanges. Individual skills, conditions and effects require calibration; no skill guarantees a win.

Development uses coach hours; swimmer practice also uses the swimmer's training capacity and must respect fatigue, recovery, health and the calendar. Coaches' ability and skills affect learning with diminishing returns and do not replace swimmer practice. Unlocks, progress, changes, active assignments and dates persist in the unified save across seasons. Meets use only skills acquired before the race. Players see goals, estimated time, tradeoffs with training and recruiting, and progress; outcomes remain uncertain. Offline opponents follow the same resource and information rules. Skills are design work, not an implemented feature.

The head coach may manage up to two associate coaches above assistant coaches. Initial staff counts follow the existing team size; a head coach may appoint associates where none exist. Starting proficiency, pay and salary ranges are fictional game assumptions, not real contracts. Within the team budget the head coach controls subordinate pay, hiring, promotion, demotion and dismissal. Changes are dated and payroll is prorated; experience and specialties can make an assistant outperform an associate or head coach.

When talks fail or the school opens a replacement search, it first considers a current associate for an interim appointment while looking externally; if no associate is available, it uses a clearly marked temporary arrangement. An interim coach must not be counted twice for hours or training contributions, and pay and authority are tracked by appointment dates. After the search the school compares the interim and external candidates and makes the permanent decision. Team commitments, budget, save and historical trust remain continuous. The current school decision uses provisional training, recruiting and management ratings plus a continuity advantage for the interim; it is not a full hiring market. A cross-school coaching market and detailed contract negotiations are future work.

## 教练人才市场 / Coaching market

学校页可模拟虚构待业主教练、其他学校在职主教练或副教练主动报价。报价包含年薪、球队预算、NCAA 目标和招募、阵容延续目标。所有报价字段均须填写，承诺人数和阵容延续目标若为零须明确输入 0；空白不会自动按零提交。公开招聘沿用代理及四周搜索流程。校方可以拒绝报价，也可安排中途换帅。中途换帅按交接日至合同到期日的天数结算剩余工资，由体育部承担并在学校页单独列账。校方比较新方案、目标和补偿金额，评分是初版游戏参数。

在职教练可提前谈妥下一站，最早在原合同到期后的可用周一上任。当前以年度赛历作为副教练合同边界。预约期继续履行原岗位，同一候选人不能同时接受两个岗位。主教练离开后，原学校开启招聘并优先考虑副主教练代理。

后续需要确定合同续签和已预约岗位冲突怎么办，谁承担主动离职后的临时交接成本，以及新教练提出的目标过高时学校怎样评估兑现能力。还可以为报价设置有效期，建立真正的自由教练名单与对手主动求职逻辑。

From the School page, simulate an approach by a fictional free agent, a head coach at another school, or another school's associate or assistant. Offers include salary, team budget, NCAA finish, and recruiting and continuity goals. Complete every offer field; enter 0 explicitly for a zero commitment or continuity target. Blank fields are not submitted as zero. Public searches use the existing interim process and four-week window. The school can reject offers or schedule a mid-contract replacement. It records remaining salary from the handover date through contract expiry as an athletics department expense. The school weighs the new terms, targets and termination pay using provisional game parameters.

Employed candidates can agree in advance and start on the first available Monday after their current contract expires. Staff contracts currently use the annual season boundary. Candidates stay at their current job until the handover and cannot accept two appointments at once. A departing head coach's school opens a search and first considers an associate as interim.

Open design decisions include renewal conflicts with scheduled hires, who covers handover costs after voluntary departures, and how schools assess whether ambitious goals are achievable. Later work can add offer expiry, a free-agent roster and autonomous applications.

已确认的严重违规可立即开除，剩余工资补偿为零。因绩效中途解雇，体育部支付剩余合同期工资。合同到期不续聘无需补偿，学校可提前约定继任者的到岗日。严重违规作为已确认的游戏事件处理，不依据现实教练的身份或传闻判断。

校方评估目标时参考教练已结算的历史名次及求职信用。缺少有效履历时按校方原目标保守估计。教练和学校的初始聘任信用都是 100。双方原则上履行已约定的聘任，上任前仍可撤回，违约方扣 20 分并取消预约与相关离任安排。数字是待校准的游戏参数。

Confirmed serious misconduct allows immediate dismissal with no remaining salary payout. Mid-contract dismissal for performance requires the athletics department to pay the remaining salary. Non-renewal at expiry carries no payout, and the school may agree on a successor's start date in advance. Misconduct is handled as a confirmed game event without making claims about actual coaches.

Schools assess promises using settled past rankings and the coach's hiring credit. With no usable record, the school estimates conservatively from its existing target. Hiring credit starts at 100 for coaches and schools. Both parties are expected to honor accepted appointments. Either may withdraw before the start date, losing 20 credit points and canceling the appointment and associated departure. These are provisional game values.

一个主教练职位可以同时收到多份报价。学校逐人面试，可先查看评分再继续约谈。决定录取时重新核实已面试者的可用性，按能力、合同条件、承诺可信度和解约成本综合择优。最高分仍不足时可全部拒绝，落选不会扣信用。

A head coaching position can receive several offers. Interview candidates individually and inspect their scores before deciding. At selection the school rechecks availability and compares ability, contract terms, credible promises and termination cost. It can decline every finalist if the best score is insufficient. Unsuccessful applicants retain their credit.

学校页面保留最近一次遴选结果，列出各候选人的报价与信用得分、能力得分和解约成本扣分。已不可聘的人选退出比较。如果所有入围者均已不可聘，学校可继续面试。

The school retains its latest selection, showing terms and credit, ability, and the deduction for severance. Candidates who are unavailable at selection drop out of the comparison. If all finalists are unavailable, interviews can continue.
