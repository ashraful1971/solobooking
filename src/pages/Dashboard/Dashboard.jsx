import PageContainer from "@/components/PageContainer";
import DashCard from "@/pages/Dashboard/components/DashCard";
import { useEffect } from "@wordpress/element";

const Dashboard = () => {
  return (
    <PageContainer title={"Dashboard"}>
      <div className="sb-space-y-6">
        <div className="sb-grid sb-grid-cols-4 sb-gap-5">
          <DashCard />
          <DashCard />
          <DashCard />
          <DashCard />
        </div>

        <div className="sb-rounded-xl sb-border bg-card text-card-foreground sb-shadow sb-col-span-4">
          <div className="sb-flex sb-flex-col sb-space-y-1.5 sb-p-6">
            <h3 className="sb-font-semibold sb-leading-none sb-tracking-tight">
              Overview
            </h3>
          </div>
          <div className="sb-p-6 sb-pt-0 sb-pl-2">
            <div className="recharts-responsive-container">
              <div className="recharts-wrapper">
                <svg
                  className="recharts-surface"
                  width="685"
                  height="350"
                  viewBox="0 0 685 350"
                >
                  <title></title>
                  <desc></desc>
                  <defs>
                    <clipPath id="recharts4-clip">
                      <rect x="65" y="5" height="310" width="615"></rect>
                    </clipPath>
                  </defs>
                  <g className="recharts-layer recharts-cartesian-axis recharts-xAxis xAxis">
                    <g className="recharts-cartesian-axis-ticks">
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="90.625"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="90.625" dy="0.71em">
                            Jan
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="141.875"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="141.875" dy="0.71em">
                            Feb
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="193.125"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="193.125" dy="0.71em">
                            Mar
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="244.375"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="244.375" dy="0.71em">
                            Apr
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="295.625"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="295.625" dy="0.71em">
                            May
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="346.875"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="346.875" dy="0.71em">
                            Jun
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="398.125"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="398.125" dy="0.71em">
                            Jul
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="449.375"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="449.375" dy="0.71em">
                            Aug
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="500.625"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="500.625" dy="0.71em">
                            Sep
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="551.875"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="551.875" dy="0.71em">
                            Oct
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="603.125"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="603.125" dy="0.71em">
                            Nov
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="bottom"
                          width="615"
                          height="30"
                          x="654.375"
                          y="323"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="middle"
                          fill="#888888"
                        >
                          <tspan x="654.375" dy="0.71em">
                            Dec
                          </tspan>
                        </text>
                      </g>
                    </g>
                  </g>
                  <g className="recharts-layer recharts-cartesian-axis recharts-yAxis yAxis">
                    <g className="recharts-cartesian-axis-ticks">
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="left"
                          width="60"
                          height="310"
                          x="57"
                          y="315"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="end"
                          fill="#888888"
                        >
                          <tspan x="57" dy="0.355em">
                            $0
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="left"
                          width="60"
                          height="310"
                          x="57"
                          y="237.5"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="end"
                          fill="#888888"
                        >
                          <tspan x="57" dy="0.355em">
                            $1500
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="left"
                          width="60"
                          height="310"
                          x="57"
                          y="160"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="end"
                          fill="#888888"
                        >
                          <tspan x="57" dy="0.355em">
                            $3000
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="left"
                          width="60"
                          height="310"
                          x="57"
                          y="82.5"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="end"
                          fill="#888888"
                        >
                          <tspan x="57" dy="0.355em">
                            $4500
                          </tspan>
                        </text>
                      </g>
                      <g className="recharts-layer recharts-cartesian-axis-tick">
                        <text
                          stroke="none"
                          font-size="12"
                          orientation="left"
                          width="60"
                          height="310"
                          x="57"
                          y="9"
                          className="recharts-text recharts-cartesian-axis-tick-value"
                          text-anchor="end"
                          fill="#888888"
                        >
                          <tspan x="57" dy="0.355em">
                            $6000
                          </tspan>
                        </text>
                      </g>
                    </g>
                  </g>
                  <g className="recharts-layer recharts-bar fill-primary">
                    <g className="recharts-layer recharts-bar-rectangles">
                      <g className="recharts-layer">
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="70.125"
                            y="54.70333333333332"
                            width="41"
                            height="260.2966666666667"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Jan"
                            d="M70.125,58.70333333333332A 4,4,0,0,1,74.125,54.70333333333332L 107.125,54.70333333333332A 4,4,0,0,1,
        111.125,58.70333333333332L 111.125,315L 70.125,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="121.375"
                            y="15.230000000000018"
                            width="41"
                            height="299.77"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Feb"
                            d="M121.375,19.230000000000018A 4,4,0,0,1,125.375,15.230000000000018L 158.375,15.230000000000018A 4,4,0,0,1,
        162.375,19.230000000000018L 162.375,315L 121.375,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="172.625"
                            y="186.04000000000005"
                            width="41"
                            height="128.95999999999995"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Mar"
                            d="M172.625,190.04000000000005A 4,4,0,0,1,176.625,186.04000000000005L 209.625,186.04000000000005A 4,4,0,0,1,
        213.625,190.04000000000005L 213.625,315L 172.625,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="223.875"
                            y="250.26166666666666"
                            width="41"
                            height="64.73833333333334"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Apr"
                            d="M223.875,254.26166666666666A 4,4,0,0,1,227.875,250.26166666666666L 260.875,250.26166666666666A 4,4,0,0,1,
        264.875,254.26166666666666L 264.875,315L 223.875,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="275.125"
                            y="30.52333333333337"
                            width="41"
                            height="284.47666666666663"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="May"
                            d="M275.125,34.52333333333337A 4,4,0,0,1,279.125,30.52333333333337L 312.125,30.52333333333337A 4,4,0,0,1,
        316.125,34.52333333333337L 316.125,315L 275.125,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="326.375"
                            y="102.85666666666665"
                            width="41"
                            height="212.14333333333335"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Jun"
                            d="M326.375,106.85666666666665A 4,4,0,0,1,330.375,102.85666666666665L 363.375,102.85666666666665A 4,4,0,0,1,
        367.375,106.85666666666665L 367.375,315L 326.375,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="377.625"
                            y="204.33"
                            width="41"
                            height="110.66999999999999"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Jul"
                            d="M377.625,208.33A 4,4,0,0,1,381.625,204.33L 414.625,204.33A 4,4,0,0,1,
        418.625,208.33L 418.625,315L 377.625,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="428.875"
                            y="65.91500000000002"
                            width="41"
                            height="249.08499999999998"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Aug"
                            d="M428.875,69.91500000000002A 4,4,0,0,1,432.875,65.91500000000002L 465.875,65.91500000000002A 4,4,0,0,1,
        469.875,69.91500000000002L 469.875,315L 428.875,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="480.125"
                            y="192.80833333333334"
                            width="41"
                            height="122.19166666666666"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Sep"
                            d="M480.125,196.80833333333334A 4,4,0,0,1,484.125,192.80833333333334L 517.125,192.80833333333334A 4,4,0,0,1,
        521.125,196.80833333333334L 521.125,315L 480.125,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="531.375"
                            y="70.92666666666668"
                            width="41"
                            height="244.07333333333332"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Oct"
                            d="M531.375,74.92666666666668A 4,4,0,0,1,535.375,70.92666666666668L 568.375,70.92666666666668A 4,4,0,0,1,
        572.375,74.92666666666668L 572.375,315L 531.375,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="582.625"
                            y="75.11166666666668"
                            width="41"
                            height="239.88833333333332"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Nov"
                            d="M582.625,79.11166666666668A 4,4,0,0,1,586.625,75.11166666666668L 619.625,75.11166666666668A 4,4,0,0,1,
        623.625,79.11166666666668L 623.625,315L 582.625,315Z"
                          ></path>
                        </g>
                        <g className="recharts-layer recharts-bar-rectangle">
                          <path
                            x="633.875"
                            y="102.95999999999998"
                            width="41"
                            height="212.04000000000002"
                            radius="4,4,0,0"
                            fill="currentColor"
                            className="recharts-rectangle fill-primary"
                            name="Dec"
                            d="M633.875,106.95999999999998A 4,4,0,0,1,637.875,102.95999999999998L 670.875,102.95999999999998A 4,4,0,0,1,
        674.875,106.95999999999998L 674.875,315L 633.875,315Z"
                          ></path>
                        </g>
                      </g>
                    </g>
                    <g className="recharts-layer"></g>
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default Dashboard;
