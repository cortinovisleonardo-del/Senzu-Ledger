$ErrorActionPreference = 'Stop'
$hubRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase


[xml]$mainXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Senzu Command Deck" Width="1240" Height="900" MinWidth="1040" MinHeight="790"
        WindowStartupLocation="CenterScreen" Background="#090D16" Foreground="#F5F6F8"
        FontFamily="Segoe UI" ResizeMode="CanResize" Opacity="1">
  <Window.Resources>
    <Style x:Key="HubButton" TargetType="Button">
      <Setter Property="Foreground" Value="#FFF8ED" />
      <Setter Property="Background" Value="#202C3B" />
      <Setter Property="BorderBrush" Value="#46566B" />
      <Setter Property="BorderThickness" Value="1" />
      <Setter Property="Padding" Value="15,11" />
      <Setter Property="FontSize" Value="13" />
      <Setter Property="FontWeight" Value="SemiBold" />
      <Setter Property="Cursor" Value="Hand" />
      <Setter Property="HorizontalContentAlignment" Value="Center" />
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="buttonBorder" Background="{TemplateBinding Background}"
                    BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}"
                    CornerRadius="7" Padding="{TemplateBinding Padding}">
              <Border.RenderTransform><ScaleTransform ScaleX="1" ScaleY="1" /></Border.RenderTransform>
              <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}" VerticalAlignment="Center" />
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True">
                <Setter TargetName="buttonBorder" Property="Background" Value="#344255" />
                <Setter TargetName="buttonBorder" Property="BorderBrush" Value="#F6B854" />
              </Trigger>
              <Trigger Property="IsPressed" Value="True"><Setter TargetName="buttonBorder" Property="Background" Value="#49372A" /></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter TargetName="buttonBorder" Property="Opacity" Value="0.52" /></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="ToolCard" TargetType="Border">
      <Setter Property="Background" Value="#121A27" />
      <Setter Property="BorderBrush" Value="#314057" />
      <Setter Property="BorderThickness" Value="1" />
      <Setter Property="CornerRadius" Value="11" />
      <Setter Property="Padding" Value="21" />
      <Setter Property="SnapsToDevicePixels" Value="True" />
    </Style>
    <Style x:Key="Kicker" TargetType="TextBlock">
      <Setter Property="Foreground" Value="#A5B2C3" />
      <Setter Property="FontSize" Value="10" />
      <Setter Property="FontWeight" Value="Bold" />
    </Style>
  </Window.Resources>
  <Grid Margin="26">
    <Grid.RowDefinitions>
      <RowDefinition Height="54" />
      <RowDefinition Height="196" />
      <RowDefinition Height="300" />
      <RowDefinition Height="*" />
      <RowDefinition Height="30" />
    </Grid.RowDefinitions>

    <Grid Grid.Row="0" Margin="0,0,0,13">
      <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="Auto" /></Grid.ColumnDefinitions>
      <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
        <Border Width="40" Height="40" CornerRadius="7" Background="#E98E3E" BorderBrush="#FFC86B" BorderThickness="2" Margin="0,0,12,0" SnapsToDevicePixels="True">
          <TextBlock Text="&#x2726;" Foreground="#321E12" FontSize="23" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center" />
        </Border>
        <StackPanel VerticalAlignment="Center">
          <TextBlock Text="SENZU  /  COMMAND DECK" FontSize="13" FontWeight="Bold" />
          <TextBlock Text="DOKKAN BOX  &#x2022;  PHONE LINK  &#x2022;  SCREEN LAB" Foreground="#8E9DB1" FontSize="9" Margin="0,3,0,0" />
        </StackPanel>
      </StackPanel>
      <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
        <Border Background="#17251F" BorderBrush="#37654D" BorderThickness="1" CornerRadius="15" Padding="12,7" VerticalAlignment="Center">
          <StackPanel Orientation="Horizontal">
            <Ellipse Width="7" Height="7" Fill="#71D69A" Margin="0,0,8,0" VerticalAlignment="Center" />
            <TextBlock Text="LOCAL  &#x2022;  FREE TOOLS" Foreground="#B6E9C6" FontSize="10" FontWeight="Bold" />
          </StackPanel>
        </Border>
        <Button x:Name="SettingsHub" Style="{StaticResource HubButton}" Padding="12,7" Margin="9,0,0,0" Content="Customize  &#x2699;" />
        <Button x:Name="ShareHub" Style="{StaticResource HubButton}" Padding="12,7" Margin="9,0,0,0" Content="Share deck  &#x2197;" />
      </StackPanel>
    </Grid>

    <Border x:Name="HeroPanel" Grid.Row="1" BorderBrush="#80512A" BorderThickness="2" CornerRadius="13" Padding="27,14" Margin="0,0,0,17" ClipToBounds="True" SnapsToDevicePixels="True">
      <Border.Background>
        <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
          <GradientStop Color="#29202A" Offset="0" /><GradientStop Color="#1A1E2B" Offset="0.54" /><GradientStop Color="#102532" Offset="1" />
        </LinearGradientBrush>
      </Border.Background>
      <Grid>
        <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="282" /></Grid.ColumnDefinitions>
        <StackPanel VerticalAlignment="Center">
          <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Border Background="#483022" BorderBrush="#A56837" BorderThickness="1" CornerRadius="8" Padding="9,4" Margin="0,0,9,0">
              <TextBlock Text="SENZU TOOLKIT" Foreground="#FFC66A" FontSize="9" FontWeight="Bold" />
            </Border>
            <TextBlock Text="YOUR ROSTER, YOUR NEXT RUN" Foreground="#AEBBCB" FontSize="9" FontWeight="Bold" VerticalAlignment="Center" />
          </StackPanel>
          <TextBlock Text="Your box. Your next battle." FontSize="31" FontWeight="Bold" Margin="0,10,0,5" />
          <TextBlock Text="Characters, teams, training, and your phone screen — all in one command deck." Foreground="#C0CBD8" FontSize="13" />
          <StackPanel Orientation="Horizontal" Margin="0,14,0,0">
            <Border Background="#22344D" BorderBrush="#477CB6" BorderThickness="1" CornerRadius="8" Padding="9,4" Margin="0,0,6,0"><TextBlock Text="AGL" Foreground="#9ACFFF" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#1D352C" BorderBrush="#4D8B63" BorderThickness="1" CornerRadius="8" Padding="9,4" Margin="0,0,6,0"><TextBlock Text="TEQ" Foreground="#B3E9A8" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#30243D" BorderBrush="#7657A0" BorderThickness="1" CornerRadius="8" Padding="9,4" Margin="0,0,6,0"><TextBlock Text="INT" Foreground="#D8BAFF" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#3C2427" BorderBrush="#A95155" BorderThickness="1" CornerRadius="8" Padding="9,4" Margin="0,0,6,0"><TextBlock Text="STR" Foreground="#FFA5A0" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#3C3220" BorderBrush="#A17D3C" BorderThickness="1" CornerRadius="8" Padding="9,4"><TextBlock Text="PHY" Foreground="#FFE18A" FontSize="9" FontWeight="Bold" /></Border>
          </StackPanel>
        </StackPanel>
        <Grid Grid.Column="1" Width="270" Height="150" HorizontalAlignment="Center" VerticalAlignment="Center" SnapsToDevicePixels="True" RenderOptions.EdgeMode="Aliased">
          <Ellipse Width="150" Height="150" Stroke="#674429" StrokeThickness="1" IsHitTestVisible="False" />
          <Ellipse Width="116" Height="116" Stroke="#BD7738" StrokeThickness="1.5" IsHitTestVisible="False" />
          <Ellipse Width="82" Height="82" Stroke="#577C87" StrokeThickness="1.5" IsHitTestVisible="False" />
          <Canvas x:Name="ShenronArt" Width="270" Height="150" IsHitTestVisible="False" SnapsToDevicePixels="True">
            <Path Data="M 20,120 C 5,91 15,50 49,30 C 83,10 124,18 140,43 C 159,72 135,93 109,79 C 87,67 95,42 119,43 C 147,44 159,70 176,82 C 190,92 203,73 204,52" Stroke="#164B3C" StrokeThickness="17" StrokeStartLineCap="Round" StrokeEndLineCap="Round" />
            <Path Data="M 20,120 C 5,91 15,50 49,30 C 83,10 124,18 140,43 C 159,72 135,93 109,79 C 87,67 95,42 119,43 C 147,44 159,70 176,82 C 190,92 203,73 204,52" Stroke="#58B96A" StrokeThickness="11" StrokeStartLineCap="Round" StrokeEndLineCap="Round" />
            <Path x:Name="ShenronHighlight" Data="M 20,120 C 5,91 15,50 49,30 C 83,10 124,18 140,43 C 159,72 135,93 109,79 C 87,67 95,42 119,43 C 147,44 159,70 176,82 C 190,92 203,73 204,52" Stroke="#B2F188" StrokeThickness="2" StrokeDashArray="2,8" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Opacity="0.9" />
            <Polygon Points="198,34 191,18 201,24 205,10 211,24 224,16 218,31" Fill="#F5D677" Stroke="#184435" StrokeThickness="2" />
            <Polygon Points="197,29 205,24 217,27 228,24 224,32 236,36 225,42 215,40 208,47 196,43 189,38" Fill="#55B968" Stroke="#164B3C" StrokeThickness="2" />
            <Polygon Points="219,29 228,24 226,32 238,36 228,40 219,38" Fill="#79D176" />
            <Ellipse Canvas.Left="206" Canvas.Top="30" Width="4" Height="4" Fill="#F24F47" Stroke="#FFE58E" StrokeThickness="0.8" />
            <Path Data="M 197,40 C 185,43 183,49 176,53 M 219,40 C 232,45 238,48 245,46 M 218,43 C 231,51 233,56 238,59" Stroke="#F3E3A0" StrokeThickness="1.8" StrokeStartLineCap="Round" />
            <Polygon Points="194,31 185,21 187,35" Fill="#75C96B" Stroke="#164B3C" StrokeThickness="1.5" />
            <Ellipse x:Name="DragonOrbit" Canvas.Left="40" Canvas.Top="44" Width="190" Height="76" Stroke="#9CEBFA" StrokeThickness="2" StrokeDashArray="2,7" Opacity="0.7" RenderTransformOrigin="0.5,0.5"><Ellipse.RenderTransform><RotateTransform /></Ellipse.RenderTransform></Ellipse>
            <Border x:Name="DragonBall1" Canvas.Left="18" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★" Foreground="#D94323" FontSize="12" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall2" Canvas.Left="51" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★" Foreground="#D94323" FontSize="7" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall3" Canvas.Left="84" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★★" Foreground="#D94323" FontSize="6" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall4" Canvas.Left="117" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★★★" Foreground="#D94323" FontSize="5" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall5" Canvas.Left="150" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★★★★" Foreground="#D94323" FontSize="4" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall6" Canvas.Left="183" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★★★★★" Foreground="#D94323" FontSize="4" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
            <Border x:Name="DragonBall7" Canvas.Left="216" Canvas.Top="119" Width="28" Height="28" CornerRadius="14" BorderBrush="#FFE58E" BorderThickness="2" SnapsToDevicePixels="True"><Border.Background><RadialGradientBrush><GradientStop Color="#FFF5B2" Offset="0"/><GradientStop Color="#FFB637" Offset="0.6"/><GradientStop Color="#E96821" Offset="1"/></RadialGradientBrush></Border.Background><TextBlock Text="★★★★★★★" Foreground="#D94323" FontSize="4" HorizontalAlignment="Center" VerticalAlignment="Center" /></Border>
          </Canvas>
          <Border x:Name="HeroMascot" Width="68" Height="68" CornerRadius="34" Background="#352319" BorderBrush="#E99B46" BorderThickness="2">
            <Border.RenderTransform><TranslateTransform /></Border.RenderTransform>
            <Canvas Width="60" Height="60" HorizontalAlignment="Center" VerticalAlignment="Center" SnapsToDevicePixels="True">
              <Polygon Points="8,31 4,12 17,20 15,3 29,17 42,3 43,20 57,12 52,34" Fill="#F7B83F" Stroke="#392016" StrokeThickness="2" />
              <Ellipse Canvas.Left="15" Canvas.Top="18" Width="32" Height="29" Fill="#FFE1B5" Stroke="#633B2C" StrokeThickness="1.5" />
              <Ellipse Canvas.Left="23" Canvas.Top="29" Width="3.5" Height="5" Fill="#25171A" />
              <Ellipse Canvas.Left="36" Canvas.Top="29" Width="3.5" Height="5" Fill="#25171A" />
              <Rectangle Canvas.Left="18" Canvas.Top="35" Width="5" Height="2" Fill="#F28F84" />
              <Rectangle Canvas.Left="40" Canvas.Top="35" Width="5" Height="2" Fill="#F28F84" />
              <Polygon Points="16,45 44,45 54,60 6,60" Fill="#E87532" Stroke="#392016" StrokeThickness="2" />
              <Polygon Points="27,46 33,46 35,52 30,56 25,52" Fill="#65D1D5" />
              <TextBlock x:Name="HeroSigil" Canvas.Left="26" Canvas.Top="43" Text="&#x2726;" Foreground="#FFF0A1" FontSize="10" FontWeight="Bold">
                <TextBlock.RenderTransform><RotateTransform Angle="-8" /></TextBlock.RenderTransform>
              </TextBlock>
            </Canvas>
          </Border>
        </Grid>
        <Border Height="4" VerticalAlignment="Top" HorizontalAlignment="Left" Width="112" CornerRadius="2" Background="#F19B48" />
        <Canvas x:Name="HeroSparkleLayer" Grid.ColumnSpan="2" IsHitTestVisible="False" ClipToBounds="True" Panel.ZIndex="5" />
      </Grid>
    </Border>

    <Grid Grid.Row="2" Margin="0,0,0,17">
      <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="17" /><ColumnDefinition Width="*" /><ColumnDefinition Width="17" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>

      <Border x:Name="RosterCard" Grid.Column="0" Style="{StaticResource ToolCard}" BorderBrush="#9B6337">
        <Grid>
          <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="*" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>
          <StackPanel>
            <StackPanel Orientation="Horizontal"><TextBlock Text="01  /  UNIT BOX" Foreground="#F2B465" FontSize="10" FontWeight="Bold" /><TextBlock Text="  &#x2726;" Foreground="#F4CA78" FontSize="10" /></StackPanel>
            <TextBlock Text="Senzu Ledger" FontSize="22" FontWeight="Bold" Margin="0,11,0,6" />
            <TextBlock Text="Import your box, inspect character kits and levels, build teams, and plan training materials." Foreground="#B5C0CE" FontSize="12" TextWrapping="Wrap" LineHeight="19" />
          </StackPanel>
          <StackPanel Grid.Row="1" Orientation="Horizontal" VerticalAlignment="Bottom" Margin="0,0,0,17">
            <Border Background="#202F3C" CornerRadius="8" Padding="9,5" Margin="0,0,6,0"><TextBlock Text="BOX" Foreground="#B8DCE5" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#30283D" CornerRadius="8" Padding="9,5" Margin="0,0,6,0"><TextBlock Text="TEAMS" Foreground="#D7C4EF" FontSize="9" FontWeight="Bold" /></Border>
            <Border Background="#3B3024" CornerRadius="8" Padding="9,5"><TextBlock Text="TRAINING" Foreground="#F1D2A4" FontSize="9" FontWeight="Bold" /></Border>
          </StackPanel>
          <Button x:Name="OpenBuilder" Grid.Row="2" Style="{StaticResource HubButton}" Background="#A9592D" BorderBrush="#E7A051" Content="Open box &amp; team builder   &#x2192;" />
        </Grid>
      </Border>

      <Border x:Name="MirrorCard" Grid.Column="2" Style="{StaticResource ToolCard}" BorderBrush="#347A8D">
        <Grid>
          <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="*" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>
          <StackPanel>
            <TextBlock Text="02  /  PHONE CONTROL" Foreground="#7CDDEC" FontSize="10" FontWeight="Bold" />
            <TextBlock Text="One phone control window" FontSize="22" FontWeight="Bold" Margin="0,11,0,6" />
            <TextBlock Text="Control-only Bluetooth mouse and mirrored control live together in Senzu Phone Control." Foreground="#B5C0CE" FontSize="12" TextWrapping="Wrap" LineHeight="19" />
          </StackPanel>
          <StackPanel Grid.Row="1" Orientation="Horizontal" VerticalAlignment="Bottom" Margin="0,0,0,17">
            <Ellipse Width="7" Height="7" Fill="#71D6E8" Margin="0,0,8,0" VerticalAlignment="Center" />
            <TextBlock Text="LOCAL  &#x2022;  FREE  &#x2022;  CONTROL &amp; MIRROR" Foreground="#A8E1E8" FontSize="9" FontWeight="Bold" />
          </StackPanel>
          <Grid Grid.Row="2">
            <Grid.ColumnDefinitions><ColumnDefinition Width="*"/><ColumnDefinition Width="8"/><ColumnDefinition Width="*"/></Grid.ColumnDefinitions>
            <Button x:Name="StartMirror" Style="{StaticResource HubButton}" Content="iPhone control  &#x2192;" />
            <Button x:Name="StartAndroidMirror" Grid.Column="2" Style="{StaticResource HubButton}" Content="Mirror Android  &#x2192;" />
          </Grid>
        </Grid>
      </Border>

      <Border x:Name="CaptureCard" Grid.Column="4" Style="{StaticResource ToolCard}" BorderBrush="#8B753F">
        <Grid>
          <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="*" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>
          <StackPanel>
            <TextBlock Text="03  /  SCREEN CAPTURE" Foreground="#F1CB68" FontSize="10" FontWeight="Bold" />
            <TextBlock Text="Capture &amp; tune" FontSize="22" FontWeight="Bold" Margin="0,11,0,6" />
            <TextBlock Text="Open Performance Center for mirror controls, theme, font, cursor, and phone-pointer speed." Foreground="#B5C0CE" FontSize="12" TextWrapping="Wrap" LineHeight="19" />
          </StackPanel>
          <Button x:Name="Smoothness" Grid.Row="1" VerticalAlignment="Bottom" HorizontalAlignment="Left" Style="{StaticResource HubButton}" Padding="12,8" Margin="0,0,0,17" Content="Tune &amp; customize" />
          <Button x:Name="Capture" Grid.Row="2" Style="{StaticResource HubButton}" Content="Take a Windows screenshot   &#x2192;" />
        </Grid>
      </Border>
    </Grid>

    <Grid Grid.Row="3" Margin="0,0,0,13">
      <Grid.ColumnDefinitions><ColumnDefinition Width="1.2*" /><ColumnDefinition Width="17" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>
      <Border x:Name="QuickCard" Grid.Column="0" Grid.ColumnSpan="3" Style="{StaticResource ToolCard}" Padding="20,17" BorderBrush="#3B5271">
        <Grid>
          <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="*" /></Grid.RowDefinitions>
          <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="Auto" /></Grid.ColumnDefinitions>
          <StackPanel>
            <TextBlock Text="QUICK START" Style="{StaticResource Kicker}" />
            <TextBlock Text="Import. Build. Train. Go." FontSize="19" FontWeight="Bold" Margin="0,8,0,5" />
            <TextBlock Text="Your roster and teams save locally in this browser. Export a JSON backup when you update your box." Foreground="#B5C0CE" FontSize="11" TextWrapping="Wrap" />
          </StackPanel>
          <StackPanel Grid.Column="1" VerticalAlignment="Top" Margin="14,0,0,0">
            <Button x:Name="MirrorHelp" Style="{StaticResource HubButton}" Padding="12,8" Content="Phone setup" />
            <Button x:Name="BoxHelp" Style="{StaticResource HubButton}" Padding="12,8" Margin="0,7,0,0" Content="Box guide" />
          </StackPanel>
          <UniformGrid Grid.Row="1" Grid.ColumnSpan="2" Columns="4" VerticalAlignment="Bottom" Margin="0,15,0,0">
            <Border Background="#202D3B" BorderBrush="#34485D" BorderThickness="1" CornerRadius="10" Padding="9,9" Margin="0,0,6,0"><StackPanel><TextBlock Text="01  /  IMPORT" Foreground="#86D3FF" FontSize="9" FontWeight="Bold" /><TextBlock Text="JSON or CSV" Foreground="#D0D7DF" FontSize="10" Margin="0,5,0,0" /></StackPanel></Border>
            <Border Background="#29253B" BorderBrush="#4F456A" BorderThickness="1" CornerRadius="10" Padding="9,9" Margin="0,0,6,0"><StackPanel><TextBlock Text="02  /  BUILD" Foreground="#D1B6FF" FontSize="9" FontWeight="Bold" /><TextBlock Text="Six unit team" Foreground="#D0D7DF" FontSize="10" Margin="0,5,0,0" /></StackPanel></Border>
            <Border Background="#352D22" BorderBrush="#665234" BorderThickness="1" CornerRadius="10" Padding="9,9" Margin="0,0,6,0"><StackPanel><TextBlock Text="03  /  TRAIN" Foreground="#FFD47D" FontSize="9" FontWeight="Bold" /><TextBlock Text="SA &amp; materials" Foreground="#D0D7DF" FontSize="10" Margin="0,5,0,0" /></StackPanel></Border>
            <Border Background="#1E3232" BorderBrush="#39615B" BorderThickness="1" CornerRadius="10" Padding="9,9"><StackPanel><TextBlock Text="04  /  CAPTURE" Foreground="#91E5D4" FontSize="9" FontWeight="Bold" /><TextBlock Text="Win + Shift + S" Foreground="#D0D7DF" FontSize="10" Margin="0,5,0,0" /></StackPanel></Border>
          </UniformGrid>
        </Grid>
      </Border>
    </Grid>

    <Grid Grid.Row="4" Margin="2,0">
      <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="Auto" /></Grid.ColumnDefinitions>
      <TextBlock Text="FAN-MADE COMPANION  &#x2022;  NO DOKKAN LOGIN REQUIRED" Foreground="#8491A4" FontSize="9" VerticalAlignment="Center" />
      <TextBlock Grid.Column="1" Text="SENZU COMMAND DECK  /  READY TO DEPLOY" Foreground="#8491A4" FontSize="9" VerticalAlignment="Center" HorizontalAlignment="Right" />
    </Grid>
  </Grid>
</Window>
'@

$mainReader = New-Object System.Xml.XmlNodeReader $mainXaml
$window = [System.Windows.Markup.XamlReader]::Load($mainReader)
$script:settingsFolder = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'SenzuCommandDeck'
$script:settingsPath = Join-Path $script:settingsFolder 'settings.ini'
$script:senzuCursor = $null

function Get-SenzuSettings {
    $settings = @{ Theme = 'Senzu Ember'; Font = 'Segoe UI'; Cursor = 'Senzu Orange'; MouseSpeed = '1.00' }
    if (Test-Path -LiteralPath $script:settingsPath) {
        foreach ($line in [System.IO.File]::ReadAllLines($script:settingsPath)) {
            $parts = $line.Split('=', 2)
            if ($parts.Count -ne 2) { continue }
            if ($parts[0] -in @('Theme','Font','Cursor','MouseSpeed')) { $settings[$parts[0]] = $parts[1].Trim() }
        }
    }
    return $settings
}

function Save-SenzuSettings([hashtable]$Settings) {
    if (-not (Test-Path -LiteralPath $script:settingsFolder -PathType Container)) { New-Item -ItemType Directory -Path $script:settingsFolder -Force | Out-Null }
    $lines = @('Theme=' + $Settings.Theme, 'Font=' + $Settings.Font, 'Cursor=' + $Settings.Cursor, 'MouseSpeed=' + $Settings.MouseSpeed)
    [System.IO.File]::WriteAllLines($script:settingsPath, $lines, [System.Text.UTF8Encoding]::new($false))
}

function New-SenzuBrush([string]$Hex) {
    return [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($Hex))
}

function Apply-SenzuSettings([hashtable]$Settings, [System.Windows.Window]$TargetWindow, [string]$ApplicationRoot) {
    $themes = @{
        'Senzu Ember' = @{ Window='#090D16'; Surface='#121A27'; Accent='#E98E3E'; Border='#80512A'; HeroStart='#29202A'; HeroEnd='#102532' }
        'Capsule Blue' = @{ Window='#091321'; Surface='#11243A'; Accent='#63C5EE'; Border='#28618A'; HeroStart='#152841'; HeroEnd='#102C38' }
        'Namek Green' = @{ Window='#09140F'; Surface='#14221B'; Accent='#80D899'; Border='#3E8053'; HeroStart='#1B3024'; HeroEnd='#102922' }
        'Saiyan Gold' = @{ Window='#120E08'; Surface='#21190F'; Accent='#F4B93E'; Border='#7D5923'; HeroStart='#352513'; HeroEnd='#1B251B' }
        'Frieza Force' = @{ Window='#0C0D18'; Surface='#17172B'; Accent='#A98BFF'; Border='#59458D'; HeroStart='#25203B'; HeroEnd='#1A2443' }
        'Majin Pink' = @{ Window='#150B14'; Surface='#241326'; Accent='#FF79C8'; Border='#8A3C76'; HeroStart='#34213B'; HeroEnd='#25122D' }
        'Kai Teal' = @{ Window='#07151A'; Surface='#10242A'; Accent='#68E3DC'; Border='#34747C'; HeroStart='#17333A'; HeroEnd='#102D36' }
        'Shadow Dragon' = @{ Window='#140A0D'; Surface='#241218'; Accent='#F36B64'; Border='#813640'; HeroStart='#35191E'; HeroEnd='#221527' }
        'Galactic Purple' = @{ Window='#100C1A'; Surface='#1B1530'; Accent='#B79BFF'; Border='#6D53A3'; HeroStart='#28203C'; HeroEnd='#1A1E3C' }
        'Android Neon' = @{ Window='#07150F'; Surface='#112219'; Accent='#8BEC74'; Border='#3E7950'; HeroStart='#1D3225'; HeroEnd='#112B25' }
        'Tournament Red' = @{ Window='#150C0C'; Surface='#241515'; Accent='#FF8666'; Border='#8A3C32'; HeroStart='#3B1E23'; HeroEnd='#271726' }
        'Shenron Jade' = @{ Window='#081410'; Surface='#12231B'; Accent='#69D7A7'; Border='#377A5C'; HeroStart='#1A3028'; HeroEnd='#102A31' }
        'Cosmic Night' = @{ Window='#0A1020'; Surface='#141E31'; Accent='#80B9FF'; Border='#45659B'; HeroStart='#1C2745'; HeroEnd='#142F3B' }
    }
    $theme = $themes[$Settings.Theme]
    if (-not $theme) { $theme = $themes['Senzu Ember'] }
    $TargetWindow.Background = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Window))
    try { $TargetWindow.FontFamily = [System.Windows.Media.FontFamily]::new($Settings.Font) } catch { $TargetWindow.FontFamily = [System.Windows.Media.FontFamily]::new('Segoe UI') }
    $hero = $TargetWindow.FindName('HeroPanel')
    $hero.BorderBrush = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Border))
    $hero.Background = [System.Windows.Media.LinearGradientBrush]::new(
        [System.Windows.Media.ColorConverter]::ConvertFromString($theme.HeroStart),
        [System.Windows.Media.ColorConverter]::ConvertFromString($theme.HeroEnd), 35)
foreach ($name in @('RosterCard','MirrorCard','CaptureCard','QuickCard')) {
        $card = $TargetWindow.FindName($name)
        $card.Background = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Surface))
        $card.BorderBrush = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Border))
    }
    $TargetWindow.FindName('OpenBuilder').Background = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Accent))
    $TargetWindow.FindName('SettingsHub').BorderBrush = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($theme.Accent))
    $cursorFiles = @{
        'Senzu Orange' = 'SenzuPointer.cur'
        'Capsule Blue' = 'SenzuPointer-CapsuleBlue.cur'
        'Namek Green' = 'SenzuPointer-NamekGreen.cur'
        'Saiyan Gold' = 'SenzuPointer-SaiyanGold.cur'
        'Frieza Purple' = 'SenzuPointer-FriezaPurple.cur'
        'Majin Pink' = 'SenzuPointer-MajinPink.cur'
        'Kai Teal' = 'SenzuPointer-KaiTeal.cur'
    }
    $cursorFile = $cursorFiles[[string]$Settings.Cursor]
    $cursorPath = if ($cursorFile) { Join-Path $ApplicationRoot $cursorFile } else { $null }
    if ($cursorPath -and (Test-Path -LiteralPath $cursorPath)) {
        $cursor = [System.Windows.Input.Cursor]::new($cursorPath)
        [System.Windows.Input.Mouse]::OverrideCursor = $cursor
        $TargetWindow.Cursor = $cursor
    }
    else {
        [System.Windows.Input.Mouse]::OverrideCursor = $null
        $TargetWindow.Cursor = [System.Windows.Input.Cursors]::Arrow
    }
}

function Show-PerformanceCenter {
    [xml]$settingsXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Senzu Performance &amp; Appearance" Width="780" Height="700" MinWidth="700" MinHeight="640" WindowStartupLocation="CenterOwner"
        Background="#0C111B" Foreground="#F3F5F8" FontFamily="Segoe UI" ResizeMode="CanResize">
  <Window.Resources>
    <Style TargetType="ComboBox">
      <Setter Property="OverridesDefaultStyle" Value="True"/><Setter Property="SnapsToDevicePixels" Value="True"/>
      <Setter Property="Background" Value="#111925"/><Setter Property="Foreground" Value="#F5F6F8"/><Setter Property="BorderBrush" Value="#46566B"/><Setter Property="BorderThickness" Value="1"/><Setter Property="FontSize" Value="12"/>
      <Setter Property="ItemContainerStyle"><Setter.Value><Style TargetType="ComboBoxItem">
        <Setter Property="Background" Value="#111925"/><Setter Property="Foreground" Value="#F5F6F8"/><Setter Property="Padding" Value="9,7"/>
        <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="ComboBoxItem"><Border x:Name="ItemFrame" Background="{TemplateBinding Background}" Padding="{TemplateBinding Padding}"><ContentPresenter TextElement.Foreground="{TemplateBinding Foreground}" VerticalAlignment="Center"/></Border><ControlTemplate.Triggers><Trigger Property="IsHighlighted" Value="True"><Setter TargetName="ItemFrame" Property="Background" Value="#344255"/></Trigger><Trigger Property="IsSelected" Value="True"><Setter TargetName="ItemFrame" Property="Background" Value="#49372A"/></Trigger></ControlTemplate.Triggers></ControlTemplate></Setter.Value></Setter>
      </Style></Setter.Value></Setter>
      <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="ComboBox"><Grid>
        <Border Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="4"/>
        <ContentPresenter Margin="9,5,30,5" VerticalAlignment="Center" HorizontalAlignment="Left" IsHitTestVisible="False" Content="{TemplateBinding SelectionBoxItem}" ContentTemplate="{TemplateBinding SelectionBoxItemTemplate}" TextElement.Foreground="{TemplateBinding Foreground}"/>
        <Path Data="M 0 0 L 4 4 L 8 0 Z" Fill="{TemplateBinding Foreground}" HorizontalAlignment="Right" VerticalAlignment="Center" Margin="0,0,11,0" IsHitTestVisible="False"/>
        <ToggleButton x:Name="DropDownToggle" Background="Transparent" BorderThickness="0" Focusable="False" IsChecked="{Binding IsDropDownOpen, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"><ToggleButton.Template><ControlTemplate TargetType="ToggleButton"><Border Background="Transparent"/></ControlTemplate></ToggleButton.Template></ToggleButton>
        <Popup x:Name="Popup" Placement="Bottom" IsOpen="{TemplateBinding IsDropDownOpen}" AllowsTransparency="True" Focusable="False" PopupAnimation="Fade"><Border Background="#111925" BorderBrush="#46566B" BorderThickness="1" CornerRadius="4" MaxHeight="{TemplateBinding MaxDropDownHeight}"><ScrollViewer CanContentScroll="True" VerticalScrollBarVisibility="Auto"><ItemsPresenter/></ScrollViewer></Border></Popup>
      </Grid></ControlTemplate></Setter.Value></Setter>
    </Style>
    <Style TargetType="Button"><Setter Property="Background" Value="#202C3B"/><Setter Property="Foreground" Value="#F5F6F8"/><Setter Property="BorderBrush" Value="#46566B"/><Setter Property="BorderThickness" Value="1"/><Setter Property="Padding" Value="13,9"/><Setter Property="FontWeight" Value="SemiBold"/><Setter Property="Cursor" Value="Hand"/></Style>
  </Window.Resources>
  <Grid Margin="25">
    <Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition Height="*"/><RowDefinition Height="Auto"/></Grid.RowDefinitions>
    <StackPanel Grid.Row="0"><TextBlock Text="SENZU  /  PERFORMANCE CENTER" Foreground="#FFC06A" FontSize="10" FontWeight="Bold"/><TextBlock Text="Tune your phone link." FontSize="28" FontWeight="Bold" Margin="0,7,0,3"/><TextBlock Text="Set the Senzu look and open the bundled mirror controls." Foreground="#B8C6D7" FontSize="13"/></StackPanel>
    <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" Margin="0,15,0,10">
      <StackPanel>
        <Border Background="#141E2C" BorderBrush="#347A8D" BorderThickness="1" CornerRadius="15" Padding="18" Margin="0,0,0,12">
          <StackPanel><TextBlock Text="APPEARANCE &amp; POINTER" Foreground="#7CDDEC" FontSize="10" FontWeight="Bold"/><Grid Margin="0,12,0,0"><Grid.ColumnDefinitions><ColumnDefinition Width="*"/><ColumnDefinition Width="14"/><ColumnDefinition Width="*"/></Grid.ColumnDefinitions><Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition Height="10"/><RowDefinition Height="Auto"/><RowDefinition Height="10"/><RowDefinition Height="Auto"/><RowDefinition Height="10"/><RowDefinition Height="Auto"/></Grid.RowDefinitions>
            <StackPanel><TextBlock Text="Theme" FontWeight="SemiBold" Margin="0,0,0,6"/><ComboBox x:Name="ThemeChoice"><ComboBoxItem Content="Senzu Ember"/><ComboBoxItem Content="Capsule Blue"/><ComboBoxItem Content="Namek Green"/><ComboBoxItem Content="Saiyan Gold"/><ComboBoxItem Content="Frieza Force"/><ComboBoxItem Content="Majin Pink"/><ComboBoxItem Content="Kai Teal"/><ComboBoxItem Content="Shadow Dragon"/><ComboBoxItem Content="Galactic Purple"/><ComboBoxItem Content="Android Neon"/><ComboBoxItem Content="Tournament Red"/><ComboBoxItem Content="Shenron Jade"/><ComboBoxItem Content="Cosmic Night"/></ComboBox></StackPanel>
            <StackPanel Grid.Column="2"><TextBlock Text="Font" FontWeight="SemiBold" Margin="0,0,0,6"/><ComboBox x:Name="FontChoice"><ComboBoxItem Content="Segoe UI"/><ComboBoxItem Content="Bahnschrift"/><ComboBoxItem Content="Arial"/></ComboBox></StackPanel>
            <StackPanel Grid.Row="2" Grid.ColumnSpan="3"><TextBlock Text="Mouse cursor skin" FontWeight="SemiBold" Margin="0,0,0,6"/><ComboBox x:Name="CursorChoice"><ComboBoxItem Content="Senzu Orange"/><ComboBoxItem Content="Capsule Blue"/><ComboBoxItem Content="Namek Green"/><ComboBoxItem Content="Saiyan Gold"/><ComboBoxItem Content="Frieza Purple"/><ComboBoxItem Content="Majin Pink"/><ComboBoxItem Content="Kai Teal"/><ComboBoxItem Content="Windows Default"/></ComboBox><TextBlock Text="Chunky shaded arrow with color-matched bevel and shadow." Foreground="#94A5BA" FontSize="10" Margin="0,6,0,0"/></StackPanel>
            <Grid Grid.Row="4" Grid.ColumnSpan="3" Margin="0,3,0,0"><Grid.ColumnDefinitions><ColumnDefinition Width="*"/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions><StackPanel><TextBlock Text="iPhone pointer speed" FontWeight="SemiBold" Margin="0,0,0,5"/><Slider x:Name="MouseSpeedSlider" Minimum="0.50" Maximum="2.00" Value="1.00" TickFrequency="0.05" IsSnapToTickEnabled="False"/><TextBlock Text="Lower is more precise; higher crosses the phone screen faster. Restart the bridge to apply." Foreground="#94A5BA" FontSize="10" TextWrapping="Wrap"/></StackPanel><TextBlock x:Name="MouseSpeedValue" Grid.Column="1" Text="1.00×" Foreground="#FFC06A" FontSize="15" FontWeight="Bold" VerticalAlignment="Center" Margin="16,0,0,0"/></Grid>
          </Grid></StackPanel>
        </Border>
        <Border Background="#121A27" BorderBrush="#80512A" BorderThickness="1" CornerRadius="15" Padding="18" Margin="0,0,0,12">
          <Grid><Grid.ColumnDefinitions><ColumnDefinition Width="*"/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions><StackPanel><TextBlock Text="AIRPLAY PREVIEW" Foreground="#FFC06A" FontSize="10" FontWeight="Bold"/><TextBlock Text="MirrorSim is included with Senzu" FontSize="16" FontWeight="Bold" Margin="0,7,0,4"/><TextBlock Text="Open its Preferences → Preview Quality for Fast, Balanced, or High. This tunes the Windows preview; the iPhone controls the AirPlay stream itself. For fewer drops, keep both devices on the same private 5 GHz Wi-Fi network." Foreground="#B5C0CE" FontSize="11" TextWrapping="Wrap" LineHeight="17" MaxWidth="530"/></StackPanel><Button x:Name="OpenMirrorSim" Grid.Column="1" Content="Open MirrorSim" VerticalAlignment="Center" Margin="15,0,0,0"/></Grid>
        </Border>
        <Border Background="#111925" BorderBrush="#34485F" BorderThickness="1" CornerRadius="15" Padding="18" Margin="0,0,0,4">
          <StackPanel><TextBlock Text="PHONE CONTROL" Foreground="#E5C16B" FontSize="10" FontWeight="Bold"/><TextBlock Text="iPhone uses the Bluetooth AssistiveTouch bridge. Android mirrors with mouse and keyboard control in its window; connect by USB and approve USB debugging once." Foreground="#B5C0CE" FontSize="11" TextWrapping="Wrap" LineHeight="17" Margin="0,8,0,0"/></StackPanel>
        </Border>
      </StackPanel>
    </ScrollViewer>
    <StackPanel Grid.Row="2">
      <TextBlock x:Name="SettingsStatus" Text="Choose options, then apply changes." Foreground="#97A9C0" FontSize="10" Margin="1,0,0,8"/>
      <StackPanel Orientation="Horizontal" HorizontalAlignment="Right"><Button x:Name="WifiSettings" Content="Wi-Fi settings" Margin="0,0,8,0"/><Button x:Name="ApplySettings" Content="Apply changes" MinWidth="126" Background="#A9592D" BorderBrush="#E7A051" Margin="0,0,8,0"/><Button x:Name="CloseSettings" Content="Done"/></StackPanel>
    </StackPanel>
  </Grid>
</Window>
'@
    $settingsReader = New-Object System.Xml.XmlNodeReader $settingsXaml
    $dialog = [System.Windows.Markup.XamlReader]::Load($settingsReader)
    $dialog.Owner = $window
    $applySenzuSettingsAction = ${function:Apply-SenzuSettings}.GetNewClosure()
    $settingsFolderForApply = $script:settingsFolder
    $settingsPathForApply = $script:settingsPath
    $deckWindowForApply = $window
    $appRootForApply = $hubRoot
    $current = Get-SenzuSettings
    foreach ($selector in @(@{ Name='ThemeChoice'; Value=$current.Theme }, @{ Name='FontChoice'; Value=$current.Font }, @{ Name='CursorChoice'; Value=$current.Cursor })) {
        $combo = $dialog.FindName($selector.Name)
        foreach ($item in $combo.Items) { if ($item.Content -eq $selector.Value) { $combo.SelectedItem = $item; break } }
        if (-not $combo.SelectedItem) { $combo.SelectedIndex = 0 }
    }
    $speed = 1.0
    [void][double]::TryParse([string]$current.MouseSpeed, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$speed)
    $dialog.FindName('MouseSpeedSlider').Value = [Math]::Max(0.5, [Math]::Min(2.0, $speed))
    $dialog.FindName('MouseSpeedValue').Text = $dialog.FindName('MouseSpeedSlider').Value.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture) + '×'
    $dialog.FindName('MouseSpeedSlider').Add_ValueChanged({ $dialog.FindName('MouseSpeedValue').Text = $dialog.FindName('MouseSpeedSlider').Value.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture) + '×' }.GetNewClosure())
    $dialog.FindName('OpenMirrorSim').Add_Click({
        $mirrorExe = Join-Path $hubRoot 'MirrorSim\MirrorSim.exe'
        if (Test-Path -LiteralPath $mirrorExe) { Start-Process -FilePath $mirrorExe -WorkingDirectory (Split-Path -Parent $mirrorExe); $dialog.FindName('SettingsStatus').Text = 'MirrorSim opened. Choose Preferences > Preview Quality there.' }
        else { $dialog.FindName('SettingsStatus').Text = 'MirrorSim is missing from the Senzu app folder.' }
    }.GetNewClosure())
    $dialog.FindName('WifiSettings').Add_Click({ Start-Process 'ms-settings:network-wifi' }.GetNewClosure())
    $dialog.FindName('ApplySettings').Add_Click({
        try {
            $next = @{ Theme = [string]$dialog.FindName('ThemeChoice').SelectedItem.Content; Font = [string]$dialog.FindName('FontChoice').SelectedItem.Content; Cursor = [string]$dialog.FindName('CursorChoice').SelectedItem.Content; MouseSpeed = $dialog.FindName('MouseSpeedSlider').Value.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture) }
            if (-not (Test-Path -LiteralPath $settingsFolderForApply -PathType Container)) { New-Item -ItemType Directory -Path $settingsFolderForApply -Force | Out-Null }
            $settingsLines = @('Theme=' + $next.Theme, 'Font=' + $next.Font, 'Cursor=' + $next.Cursor, 'MouseSpeed=' + $next.MouseSpeed)
            [System.IO.File]::WriteAllLines($settingsPathForApply, $settingsLines, [System.Text.UTF8Encoding]::new($false))
            & $applySenzuSettingsAction $next $deckWindowForApply $appRootForApply
            $dialog.FindName('SettingsStatus').Text = 'Changes applied and saved on this PC. Restart the bridge to apply cursor and pointer speed there.'
        }
        catch {
            $dialog.FindName('SettingsStatus').Text = 'Could not apply changes: ' + $_.Exception.Message
        }
    }.GetNewClosure())
    $dialog.FindName('CloseSettings').Add_Click({ $dialog.Close() }.GetNewClosure())
    $dialog.ShowDialog() | Out-Null
}

Apply-SenzuSettings (Get-SenzuSettings) $window $hubRoot

function Show-HubMessage {
    param([string]$Title, [string]$Message)
    [System.Windows.MessageBox]::Show($window, $Message, $Title, [System.Windows.MessageBoxButton]::OK, [System.Windows.MessageBoxImage]::Information) | Out-Null
}

function Show-ShareDialog {
    [xml]$shareXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Share Senzu Command Deck" Width="670" Height="740" MinWidth="630" MinHeight="700" WindowStartupLocation="CenterOwner"
        Background="#0C111B" Foreground="#F3F5F8" FontFamily="Segoe UI" ResizeMode="NoResize">
  <Grid Margin="24">
    <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /><RowDefinition Height="*" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>
    <StackPanel>
      <TextBlock Text="SENZU  /  SHARE DECK" Foreground="#F0B65C" FontSize="10" FontWeight="Bold" />
      <TextBlock Text="Send the tools to a friend." FontSize="25" FontWeight="Bold" Margin="0,6,0,4" />
      <TextBlock Text="Build a Windows installer or a Mac-ready ZIP, then choose how to send it." Foreground="#AEBBCB" FontSize="12" />
    </StackPanel>
    <Border Grid.Row="1" Background="#171F2C" BorderBrush="#34485F" BorderThickness="1" CornerRadius="12" Padding="13" Margin="0,17,0,14">
      <TextBlock x:Name="ShareStatus" Text="Ready to package the app. Your local roster is not included." Foreground="#C6D4E5" FontSize="11" TextWrapping="Wrap" />
    </Border>
    <Grid Grid.Row="2">
      <Grid.ColumnDefinitions><ColumnDefinition Width="*" /><ColumnDefinition Width="12" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>
      <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="10" /><RowDefinition Height="Auto" /><RowDefinition Height="10" /><RowDefinition Height="Auto" /><RowDefinition Height="10" /><RowDefinition Height="Auto" /><RowDefinition Height="10" /><RowDefinition Height="Auto" /><RowDefinition Height="*" /></Grid.RowDefinitions>
      <Button x:Name="BuildZip" Grid.Column="0" Grid.Row="0" Content="Build standalone EXE" Background="#A9592D" BorderBrush="#E7A051" Foreground="#FFF8ED" Padding="14,14" FontWeight="Bold" Cursor="Hand" />
      <Button x:Name="BuildMacZip" Grid.Column="2" Grid.Row="0" Content="Build Mac ZIP" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="14,14" Cursor="Hand" />
      <Button x:Name="OpenZip" Grid.Column="0" Grid.Row="2" Content="Show Windows EXE" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="14,14" Cursor="Hand" />
      <Button x:Name="OpenMacZip" Grid.Column="2" Grid.Row="2" Content="Show Mac ZIP" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="14,14" Cursor="Hand" />
      <Button x:Name="WhatsApp" Grid.Column="0" Grid.Row="4" Content="Open WhatsApp Web (Windows EXE)" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="14,14" Cursor="Hand" />
      <Button x:Name="CopyMacZipPath" Grid.Column="2" Grid.Row="4" Content="Copy Mac ZIP path" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="14,14" Cursor="Hand" />
      <Button x:Name="ShareRoster" Grid.ColumnSpan="3" Grid.Row="6" Content="Share my roster backup  &#x2197;" Background="#182431" BorderBrush="#3B6378" Foreground="#D7F1F4" Padding="14,12" Cursor="Hand" />
      <Button x:Name="AirDropPhone" Grid.ColumnSpan="3" Grid.Row="8" Content="AirDrop Mac ZIP via iPhone  &#x2197;" Background="#A9592D" BorderBrush="#E7A051" Foreground="#FFF8ED" Padding="14,13" FontWeight="Bold" Cursor="Hand" />
      <Border Grid.ColumnSpan="3" Grid.Row="9" Background="#161B25" BorderBrush="#373440" BorderThickness="1" CornerRadius="10" Padding="12" Margin="0,12,0,0" VerticalAlignment="Top">
        <StackPanel>
          <TextBlock Text="TRANSFER OPTIONS" Foreground="#E5C16B" FontSize="9" FontWeight="Bold" />
          <TextBlock Text="AirDrop handoff: scan the QR code with your iPhone, download Senzu-Mac.zip, then share it from Files → Downloads to the Mac. Keep the iPhone and PC on the same Wi-Fi. The temporary link serves only the ZIP and expires after 10 minutes." Foreground="#AAB6C6" FontSize="10" TextWrapping="Wrap" LineHeight="16" Margin="0,7,0,0" />
          <TextBlock Text="The Mac ZIP contains the browser-based Ledger and Mac launch scripts. The standalone EXE is for Windows only; use WhatsApp or USB to send it to a Windows PC." Foreground="#AAB6C6" FontSize="10" TextWrapping="Wrap" LineHeight="16" Margin="0,7,0,0" />
          <TextBlock Text="For your roster, Senzu Ledger has a separate JSON backup so friends start with their own box unless you choose to share yours." Foreground="#8292A7" FontSize="10" TextWrapping="Wrap" Margin="0,8,0,0" />
        </StackPanel>
      </Border>
    </Grid>
    <Button x:Name="CloseShare" Grid.Row="3" Content="Done" HorizontalAlignment="Right" Background="#202C3B" BorderBrush="#46566B" Foreground="#F5F6F8" Padding="18,9" Margin="0,14,0,0" Cursor="Hand" />
  </Grid>
</Window>
'@
    $shareReader = New-Object System.Xml.XmlNodeReader $shareXaml
    $dialog = [System.Windows.Markup.XamlReader]::Load($shareReader)
    $dialog.Owner = $window
    $shareRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Senzu Shareables'
    $archive = Join-Path $shareRoot 'Senzu-Command-Deck.exe'
    $macArchive = Join-Path $shareRoot 'Senzu-Mac.zip'
    $packager = Join-Path $hubRoot 'Build-Shareable-EXE.ps1'
    $macPackager = Join-Path $hubRoot 'Build-Mac-Shareable.ps1'
    $airDropHandoff = Join-Path $hubRoot 'SenzuAirDropHandoff.exe'
    $status = $dialog.FindName('ShareStatus')
    $openZip = $dialog.FindName('OpenZip')
    if (-not (Test-Path -LiteralPath $archive)) { $openZip.IsEnabled = $false }
    $openMacZip = $dialog.FindName('OpenMacZip')
    $copyMacZip = $dialog.FindName('CopyMacZipPath')
    if (-not (Test-Path -LiteralPath $macArchive)) { $openMacZip.IsEnabled = $false; $copyMacZip.IsEnabled = $false }
    $openZip.Add_Click({
        if (Test-Path -LiteralPath $archive) { Start-Process -FilePath 'explorer.exe' -ArgumentList ('/select,"' + $archive + '"') }
        else { $status.Text = 'Build the EXE first.' }
    }.GetNewClosure())
    $dialog.FindName('WhatsApp').Add_Click({
        if (-not (Test-Path -LiteralPath $archive)) { $status.Text = 'Build the EXE first, then attach it in WhatsApp Web.'; return }
        Start-Process -FilePath 'https://web.whatsapp.com/'
        $status.Text = 'WhatsApp Web opened. Attach Senzu-Command-Deck.exe in the chat.'
    }.GetNewClosure())
    $openMacZip.Add_Click({
        if (Test-Path -LiteralPath $macArchive) { Start-Process -FilePath 'explorer.exe' -ArgumentList ('/select,"' + $macArchive + '"') }
        else { $status.Text = 'Build the Mac ZIP first.' }
    }.GetNewClosure())
    $copyMacZip.Add_Click({
        if (Test-Path -LiteralPath $macArchive) { [System.Windows.Clipboard]::SetText($macArchive); $status.Text = 'Mac ZIP path copied. Send Senzu-Mac.zip to the Mac user.' }
        else { $status.Text = 'Build the Mac ZIP first.' }
    }.GetNewClosure())
    $dialog.FindName('AirDropPhone').Add_Click({
        if (-not (Test-Path -LiteralPath $macArchive)) { $status.Text = 'Build the Mac ZIP first, then start the iPhone AirDrop handoff.'; return }
        if (-not (Test-Path -LiteralPath $airDropHandoff)) { $status.Text = 'The AirDrop handoff component is missing. Rebuild or repair Senzu to restore it.'; return }
        try {
            Start-Process -FilePath $airDropHandoff -ArgumentList ('"' + $macArchive + '"') -WorkingDirectory $hubRoot
            $status.Text = 'Mac package handoff opened. Scan with your iPhone, download Senzu-Mac.zip, then AirDrop it from Files to the Mac.'
        }
        catch { $status.Text = 'Could not start the iPhone handoff: ' + $_.Exception.Message }
    }.GetNewClosure())
    $dialog.FindName('ShareRoster').Add_Click({
        $builderPath = Join-Path $hubRoot 'index.html'
        if (Test-Path -LiteralPath $builderPath) { Start-Process -FilePath $builderPath }
        $status.Text = 'In Senzu Ledger, choose Backup / export → Download JSON backup. That file contains your roster and saved teams.'
    }.GetNewClosure())
    $dialog.FindName('BuildZip').Add_Click({
        if (-not (Test-Path -LiteralPath $packager)) { $status.Text = 'The package builder is missing from this folder.'; return }
        $button = $dialog.FindName('BuildZip'); $button.IsEnabled = $false; $status.Text = 'Packing all tools and licenses into the standalone EXE…'
        $quotedScript = '"' + $packager + '"'
        $process = Start-Process -FilePath 'powershell.exe' -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File ' + $quotedScript) -PassThru -WindowStyle Hidden
        $timer = New-Object System.Windows.Threading.DispatcherTimer
        $timer.Interval = [TimeSpan]::FromMilliseconds(350)
        $state = @{ Process = $process; Timer = $timer; Button = $button; Status = $status; Archive = $archive }
        $timer.Add_Tick({
            if ($state.Process.HasExited) {
                $state.Timer.Stop(); $state.Button.IsEnabled = $true
                if ($state.Process.ExitCode -eq 0 -and (Test-Path -LiteralPath $state.Archive)) {
                    $size = [Math]::Round((Get-Item -LiteralPath $state.Archive).Length / 1MB, 1)
                    $state.Status.Text = 'Standalone EXE is ready (' + $size + ' MB). Use Show EXE in Explorer or Open WhatsApp Web.'
                    $dialog.FindName('OpenZip').IsEnabled = $true
                }
                else { $state.Status.Text = 'The EXE could not be built. Check that this folder is writable, then try again.' }
            }
        }.GetNewClosure())
        $timer.Start()
    }.GetNewClosure())
    $dialog.FindName('BuildMacZip').Add_Click({
        if (-not (Test-Path -LiteralPath $macPackager)) { $status.Text = 'The Mac package builder is missing from this folder.'; return }
        $button = $dialog.FindName('BuildMacZip'); $button.IsEnabled = $false; $status.Text = 'Packing the Mac-compatible Ledger and launch scripts…'
        $quotedScript = '"' + $macPackager + '"'
        $process = Start-Process -FilePath 'powershell.exe' -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File ' + $quotedScript) -PassThru -WindowStyle Hidden
        $timer = New-Object System.Windows.Threading.DispatcherTimer
        $timer.Interval = [TimeSpan]::FromMilliseconds(350)
        $state = @{ Process = $process; Timer = $timer; Button = $button; Status = $status; Archive = $macArchive; Dialog = $dialog }
        $timer.Add_Tick({
            if ($state.Process.HasExited) {
                $state.Timer.Stop(); $state.Button.IsEnabled = $true
                if ($state.Process.ExitCode -eq 0 -and (Test-Path -LiteralPath $state.Archive)) {
                    $size = [Math]::Round((Get-Item -LiteralPath $state.Archive).Length / 1MB, 1)
                    $state.Status.Text = 'Mac ZIP is ready (' + $size + ' MB). It contains Senzu Ledger and the Mac setup guide.'
                    $state.Dialog.FindName('OpenMacZip').IsEnabled = $true; $state.Dialog.FindName('CopyMacZipPath').IsEnabled = $true
                }
                else { $state.Status.Text = 'The Mac ZIP could not be built. Check that Documents\\Senzu Shareables is writable, then try again.' }
            }
        }.GetNewClosure())
        $timer.Start()
    }.GetNewClosure())
    $dialog.FindName('CloseShare').Add_Click({ $dialog.Close() }.GetNewClosure())
    $dialog.ShowDialog() | Out-Null
}

function Start-ScaleMotion {
    param([System.Windows.FrameworkElement]$Element, [double]$Scale)
    $animation = [System.Windows.Media.Animation.DoubleAnimation]::new()
    $animation.To = $Scale
    $animation.Duration = [System.Windows.Duration]::new([TimeSpan]::FromMilliseconds(160))
    $animation.EasingFunction = [System.Windows.Media.Animation.QuadraticEase]::new()
    $Element.RenderTransform.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleXProperty, $animation)
    $Element.RenderTransform.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $animation)
}

function Add-HoverPolish {
    param([System.Windows.FrameworkElement]$Element, [System.Windows.Media.Brush]$AccentBrush)
    $scaleMotionAction = ${function:Start-ScaleMotion}.GetNewClosure()
    $Element.RenderTransformOrigin = [System.Windows.Point]::new(0.5,0.5)
    $Element.RenderTransform = [System.Windows.Media.ScaleTransform]::new(1,1)
    $normalBrush = $Element.BorderBrush
    $glow = $null
    if ($Element -is [System.Windows.Controls.Border] -and $AccentBrush) {
        $glow = [System.Windows.Media.Effects.DropShadowEffect]::new()
        $glow.Color = $AccentBrush.Color
        $glow.BlurRadius = 0
        $glow.ShadowDepth = 0
        $glow.Opacity = 0.82
        $Element.Effect = $glow
    }
    $Element.Add_MouseEnter({
        & $scaleMotionAction -Element $Element -Scale 1.035
        if ($Element -is [System.Windows.Controls.Border]) { $Element.BorderBrush = $AccentBrush }
        if ($glow) {
            $glowIn = [System.Windows.Media.Animation.DoubleAnimation]::new(0, 25, [System.Windows.Duration]::new([TimeSpan]::FromMilliseconds(190)))
            $glow.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::BlurRadiusProperty, $glowIn)
        }
    }.GetNewClosure())
    $Element.Add_MouseLeave({
        & $scaleMotionAction -Element $Element -Scale 1.0
        if ($Element -is [System.Windows.Controls.Border]) { $Element.BorderBrush = $normalBrush }
        if ($glow) {
            $glowOut = [System.Windows.Media.Animation.DoubleAnimation]::new(0, [System.Windows.Duration]::new([TimeSpan]::FromMilliseconds(240)))
            $glow.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::BlurRadiusProperty, $glowOut)
        }
    }.GetNewClosure())
}

foreach ($name in @('OpenBuilder','StartMirror','StartAndroidMirror','Capture','Smoothness','MirrorHelp','BoxHelp','ShareHub','SettingsHub')) {
    $button = $window.FindName($name)
    Add-HoverPolish -Element $button -AccentBrush $null
}
foreach ($entry in @(
    @{ Name = 'RosterCard'; Accent = '#E7A051' },
    @{ Name = 'MirrorCard'; Accent = '#71D6E8' },
    @{ Name = 'CaptureCard'; Accent = '#F1CB68' },
    @{ Name = 'QuickCard'; Accent = '#88C8F2' }
)) {
    $card = $window.FindName($entry.Name)
    $accent = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($entry.Accent))
    Add-HoverPolish -Element $card -AccentBrush $accent
}

$window.FindName('OpenBuilder').Add_Click({
    $builderPath = Join-Path $hubRoot 'index.html'
    if (Test-Path -LiteralPath $builderPath) {
        $catalogService = Join-Path $hubRoot 'Start-Ledger-Catalog-Service.ps1'
        $powerShell = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
        $serviceUrl = 'http://127.0.0.1:43871/'
        $ready = $false
        if (Test-Path -LiteralPath $catalogService -PathType Leaf) {
            try { Invoke-WebRequest -Uri ($serviceUrl + 'api/health') -UseBasicParsing -TimeoutSec 1 | Out-Null; $ready = $true } catch { }
            if (-not $ready -and (Test-Path -LiteralPath $powerShell -PathType Leaf)) {
                Start-Process -FilePath $powerShell -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $catalogService + '"'),'-Port','43871') -WorkingDirectory $hubRoot -WindowStyle Hidden | Out-Null
                for ($attempt = 0; $attempt -lt 40 -and -not $ready; $attempt++) {
                    Start-Sleep -Milliseconds 250
                    try { Invoke-WebRequest -Uri ($serviceUrl + 'api/health') -UseBasicParsing -TimeoutSec 1 | Out-Null; $ready = $true } catch { }
                }
            }
        }
        if (-not $ready) {
            Show-HubMessage 'Catalog service unavailable' 'Senzu could not start its local DOKKAN.FYI catalog service. Repair Senzu, then open the Ledger from this Command Deck again.'
            return
        }
        $builderUri = [System.Uri]::new($builderPath)
        $cursorChoice = [Uri]::EscapeDataString([string](Get-SenzuSettings).Cursor)
        Start-Process -FilePath ($builderUri.AbsoluteUri + '?cursor=' + $cursorChoice)
    }
    else {
        Show-HubMessage 'Builder not found' 'index.html is missing from the launcher folder. Keep index.html, dokkan.css, and dokkan.js together.'
    }
})

$window.FindName('StartMirror').Add_Click({
    $bridgeExe = Join-Path $hubRoot 'SenzuMouseBridge\SenzuMouseBridge.exe'
    if (Test-Path -LiteralPath $bridgeExe) {
        Start-Process -FilePath $bridgeExe -ArgumentList '--iphone' -WorkingDirectory (Split-Path -Parent $bridgeExe)
        return
    }
    Show-HubMessage 'Phone control is missing' 'Repair Senzu to restore the integrated iPhone control and MirrorSim tools.'
})

$window.FindName('StartAndroidMirror').Add_Click({
    $bridgeExe = Join-Path $hubRoot 'SenzuMouseBridge\SenzuMouseBridge.exe'
    if (Test-Path -LiteralPath $bridgeExe) {
        Start-Process -FilePath $bridgeExe -ArgumentList '--android' -WorkingDirectory (Split-Path -Parent $bridgeExe)
        return
    }
    Show-HubMessage 'Phone control is missing' 'Repair Senzu to restore the integrated Android control and scrcpy tools.'
})

$window.FindName('Capture').Add_Click({
    try { Start-Process -FilePath 'ms-screenclip:' }
    catch { Show-HubMessage 'Screenshot shortcut' 'Press Win+Shift+S to open Windows Snipping Tool.' }
})

$window.FindName('Smoothness').Add_Click({ Show-PerformanceCenter })

$window.FindName('MirrorHelp').Add_Click({
    $message = 'IPHONE' + [Environment]::NewLine +
        '1. Click iPhone control to open Senzu Phone Control. It includes the control-only digital space, Bluetooth mouse, and Mirror + control in the same window.' + [Environment]::NewLine +
        '2. Connect the unlocked iPhone by trusted USB and make sure Developer Mode is on. If its switch is missing, click Show Developer Mode setting in Senzu Phone Control, then enable it in Settings > Privacy & Security > Developer Mode and restart.' + [Environment]::NewLine +
        '3. Choose Mirror + control in this window. Senzu prepares the free iPhone tools and matching Apple developer image on first use. Keep the phone connected and unlocked while it prepares.' + [Environment]::NewLine +
        '4. When the live screen appears, click and drag on it. iOS 27+ CoreDevice mode sends native touch and does not use AssistiveTouch or the Bluetooth mouse. Press Ctrl+Alt+Esc to return to control-only mode.' + [Environment]::NewLine + [Environment]::NewLine +
        'Control-only mode still uses the Bluetooth mouse: pair Senzu in iPhone Bluetooth settings, turn on AssistiveTouch, and select Senzu under Devices. The HD mirror currently starts over USB.' + [Environment]::NewLine + [Environment]::NewLine +
        'The screen is shared with Senzu Ledger by selecting the Senzu Phone Control window in its screen-sharing prompt. PC screenshots use Win+Shift+S.'
    Show-HubMessage 'Phone control setup' $message
})

$window.FindName('BoxHelp').Add_Click({
    $message = 'Open the builder, then choose Import a box for JSON or CSV. You can also load the card catalog and add cards manually. Use the Character box to inspect and edit character levels, SA targets, kits, links, categories, and progress. The Team builder has six slots and saved teams; the Training lab builds a level and SA materials checklist.' + [Environment]::NewLine + [Environment]::NewLine +
        'Your box saves locally in this browser. Use Backup / export to save a JSON copy before clearing browser data or changing devices. The tool does not log into Dokkan or access account credentials.'
    Show-HubMessage 'Senzu Ledger box guide' $message
})

$window.FindName('ShareHub').Add_Click({ Show-ShareDialog })
$window.FindName('SettingsHub').Add_Click({ Show-PerformanceCenter })
$window.Add_Closed({ [System.Windows.Input.Mouse]::OverrideCursor = $null }.GetNewClosure())

$pulse = [System.Windows.Media.Animation.DoubleAnimation]::new()
$pulse.From = 0.72
$pulse.To = 1.0
$pulse.Duration = [System.Windows.Duration]::new([TimeSpan]::FromSeconds(1.15))
$pulse.AutoReverse = $true
$pulse.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
$window.FindName('HeroSigil').BeginAnimation([System.Windows.UIElement]::OpacityProperty, $pulse)
$turn = [System.Windows.Media.Animation.DoubleAnimation]::new()
$turn.From = -8
$turn.To = 8
$turn.Duration = [System.Windows.Duration]::new([TimeSpan]::FromSeconds(2.8))
$turn.AutoReverse = $true
$turn.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
$window.FindName('HeroSigil').RenderTransform.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $turn)
$window.Add_Loaded({
    $layer = $window.FindName('HeroSparkleLayer')
    $layer.UpdateLayout()
    if ($layer.Children.Count -gt 0) { return }
    $width = [Math]::Max(500, $layer.ActualWidth)
    $height = [Math]::Max(130, $layer.ActualHeight)
    $random = [System.Random]::new()
    $sparkleColors = @('#FFF0A1','#8DEBFA','#FFC166','#E5C7FF')
    for ($i = 0; $i -lt 18; $i++) {
        $star = [System.Windows.Controls.TextBlock]::new()
        $star.Text = if (($i % 3) -eq 0) { '✧' } elseif (($i % 3) -eq 1) { '✦' } else { '▪' }
        $star.FontSize = if ($star.Text -eq '▪') { 7 + $random.Next(5) } else { 11 + $random.Next(9) }
        $star.FontWeight = [System.Windows.FontWeights]::Bold
        $star.Foreground = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.ColorConverter]::ConvertFromString($sparkleColors[$i % $sparkleColors.Count]))
        $star.Effect = [System.Windows.Media.Effects.DropShadowEffect]@{ Color = [System.Windows.Media.ColorConverter]::ConvertFromString($sparkleColors[$i % $sparkleColors.Count]); BlurRadius = 9; ShadowDepth = 0; Opacity = 0.95 }
        $move = [System.Windows.Media.TranslateTransform]::new()
        $spin = [System.Windows.Media.RotateTransform]::new()
        $group = [System.Windows.Media.TransformGroup]::new()
        $group.Children.Add($move); $group.Children.Add($spin)
        $star.RenderTransformOrigin = [System.Windows.Point]::new(0.5,0.5)
        $star.RenderTransform = $group
        $left = ($width * 0.70) + ($random.NextDouble() * $width * 0.27)
        $top = 9 + ($random.NextDouble() * [Math]::Max(20, $height - 28))
        [System.Windows.Controls.Canvas]::SetLeft($star, $left)
        [System.Windows.Controls.Canvas]::SetTop($star, $top)
        [void]$layer.Children.Add($star)

        $fade = [System.Windows.Media.Animation.DoubleAnimation]::new(0.08, 1.0, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(0.8 + $random.NextDouble() * 1.6)))
        $fade.AutoReverse = $true; $fade.BeginTime = [TimeSpan]::FromMilliseconds($random.Next(0, 1800)); $fade.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $star.BeginAnimation([System.Windows.UIElement]::OpacityProperty, $fade)
        $drift = [System.Windows.Media.Animation.DoubleAnimation]::new(-8, 8, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(1.8 + $random.NextDouble() * 2.4)))
        $drift.AutoReverse = $true; $drift.BeginTime = [TimeSpan]::FromMilliseconds($random.Next(0, 900)); $drift.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $move.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $drift)
        $spinStar = [System.Windows.Media.Animation.DoubleAnimation]::new(-35, 35, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(2.0 + $random.NextDouble() * 2.0)))
        $spinStar.AutoReverse = $true; $spinStar.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $spin.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $spinStar)
    }
    $highlight = $window.FindName('ShenronHighlight')
    $flow = [System.Windows.Media.Animation.DoubleAnimation]::new(0, 28, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(3.2)))
    $flow.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
    $highlight.BeginAnimation([System.Windows.Shapes.Shape]::StrokeDashOffsetProperty, $flow)
    $orbit = $window.FindName('DragonOrbit')
    $orbitTurn = [System.Windows.Media.Animation.DoubleAnimation]::new(0, 360, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(16)))
    $orbitTurn.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
    $orbit.RenderTransform.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, $orbitTurn)
    for ($i = 1; $i -le 7; $i++) {
        $ball = $window.FindName('DragonBall' + $i)
        $ballMove = [System.Windows.Media.TranslateTransform]::new()
        $ball.RenderTransform = $ballMove
        $ballDrift = [System.Windows.Media.Animation.DoubleAnimation]::new(-3, 3, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(0.75 + (($i % 3) * 0.12))))
        $ballDrift.AutoReverse = $true
        $ballDrift.BeginTime = [TimeSpan]::FromMilliseconds($i * 130)
        $ballDrift.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $ballMove.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $ballDrift)
        $ballAura = [System.Windows.Media.Effects.DropShadowEffect]::new()
        $ballAura.Color = '#FFB938'; $ballAura.BlurRadius = 8; $ballAura.ShadowDepth = 0; $ballAura.Opacity = 0.75
        $ball.Effect = $ballAura
        $ballPulse = [System.Windows.Media.Animation.DoubleAnimation]::new(5, 17, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(1.1 + (($i % 2) * 0.2))))
        $ballPulse.AutoReverse = $true; $ballPulse.BeginTime = [TimeSpan]::FromMilliseconds($i * 170); $ballPulse.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
        $ballAura.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::BlurRadiusProperty, $ballPulse)
    }
    $mascot = $window.FindName('HeroMascot')
    $bob = [System.Windows.Media.Animation.DoubleAnimation]::new(-3, 3, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(1.1)))
    $bob.AutoReverse = $true; $bob.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
    $mascot.RenderTransform.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $bob)
    $aura = [System.Windows.Media.Effects.DropShadowEffect]@{ Color = '#FFB649'; BlurRadius = 8; ShadowDepth = 0; Opacity = 0.85 }
    $mascot.Effect = $aura
    $auraPulse = [System.Windows.Media.Animation.DoubleAnimation]::new(8, 23, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(1.0)))
    $auraPulse.AutoReverse = $true; $auraPulse.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
    $aura.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::BlurRadiusProperty, $auraPulse)
    $heroPanel = $window.FindName('HeroPanel')
    $heroGlow = [System.Windows.Media.Effects.DropShadowEffect]::new()
    $heroGlow.Color = '#FF9C3B'; $heroGlow.BlurRadius = 7; $heroGlow.ShadowDepth = 0; $heroGlow.Opacity = 0.45
    $heroPanel.Effect = $heroGlow
    $heroPulse = [System.Windows.Media.Animation.DoubleAnimation]::new(7, 18, [System.Windows.Duration]::new([TimeSpan]::FromSeconds(2.0)))
    $heroPulse.AutoReverse = $true; $heroPulse.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever
    $heroGlow.BeginAnimation([System.Windows.Media.Effects.DropShadowEffect]::BlurRadiusProperty, $heroPulse)
}.GetNewClosure())
$window.ShowDialog() | Out-Null
